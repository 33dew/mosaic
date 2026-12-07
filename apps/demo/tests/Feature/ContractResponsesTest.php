<?php

use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\File;
use Laravel\Sanctum\Sanctum;
use Mosaic\Schema\FieldDefinition;
use Mosaic\Schema\SchemaBuilder;

use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\seed;

it('records real responses of every resource for the contract test', function (): void {
    seed();
    Sanctum::actingAs(User::query()->firstOrFail());

    $responses = [];

    foreach (app(SchemaBuilder::class)->definition() as $resource) {
        $includes = array_values(array_map(
            fn (FieldDefinition $field): string => $field->attribute,
            array_filter($resource->fields, fn (FieldDefinition $field): bool => $field->type === 'belongsTo'),
        ));
        $include = $includes === [] ? '' : '&include='.implode(',', $includes);
        $record = ['resource' => $resource->key, 'include' => $includes];

        $list = getJson("/api/{$resource->key}?page[size]=3&abilities=1{$include}")->assertOk();
        $responses[] = [...$record, 'kind' => 'list', 'path' => "/{$resource->key}", 'method' => 'get', 'body' => $list->json()];

        $cursor = getJson("/api/{$resource->key}?page[size]=2&page[cursor]=")->assertOk();
        $responses[] = [...$record, 'include' => [], 'kind' => 'cursor', 'path' => "/{$resource->key}", 'method' => 'get', 'body' => $cursor->json()];

        $id = $list->json('data.0.id');

        if (! is_int($id) && ! is_string($id)) {
            continue;
        }

        $show = getJson("/api/{$resource->key}/{$id}?abilities=1{$include}")->assertOk();
        $responses[] = [...$record, 'kind' => 'record', 'path' => "/{$resource->key}/{id}", 'method' => 'get', 'body' => $show->json()];

        foreach ($resource->metrics as $metric) {
            $result = getJson("/api/{$resource->key}/metrics/{$metric->key}")->assertOk();
            $responses[] = [...$record, 'include' => [], 'kind' => 'metric', 'metric' => $metric->key, 'path' => "/{$resource->key}/metrics/{$metric->key}", 'method' => 'get', 'body' => $result->json()];
        }

        foreach ($resource->fields as $field) {
            if (! $field->isToMany()) {
                continue;
            }

            $related = getJson("/api/{$resource->key}/{$id}/{$field->attribute}?page[size]=3&abilities=1")->assertOk();
            $responses[] = [...$record, 'include' => [], 'kind' => 'relation', 'relation' => $field->attribute, 'path' => "/{$resource->key}/{id}/{$field->attribute}", 'method' => 'get', 'body' => $related->json()];
        }
    }

    $action = postJson('/api/products/actions/publish-products', ['ids' => [Product::query()->value('id')]])->assertOk();
    $responses[] = ['resource' => 'products', 'include' => [], 'kind' => 'action', 'path' => '/products/actions/publish-products', 'method' => 'post', 'body' => $action->json()];

    $search = getJson('/api/mosaic/search?search='.urlencode(Product::query()->firstOrFail()->name))->assertOk()->assertJsonPath('data.0.resource', 'products');
    $responses[] = ['resource' => 'products', 'include' => [], 'kind' => 'search', 'path' => '/mosaic/search', 'method' => 'get', 'body' => $search->json()];

    expect(data_get($responses, '0.body.data.0._abilities'))->toHaveKeys(['view', 'update', 'delete', 'restore', 'force_delete']);
    expect(collect($responses)->pluck('kind')->unique()->sort()->values()->all())->toBe(['action', 'cursor', 'list', 'metric', 'record', 'relation', 'search']);

    $output = getenv('MOSAIC_CONTRACT_OUTPUT');

    if (is_string($output) && $output !== '') {
        File::ensureDirectoryExists(dirname($output));
        File::put($output, json_encode($responses, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR));
    }
});
