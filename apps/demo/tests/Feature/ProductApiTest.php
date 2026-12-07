<?php

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Laravel\Sanctum\Sanctum;

use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;

beforeEach(function (): void {
    Sanctum::actingAs(User::factory()->create());
});

it('lists products with filters, sorting, search and includes', function (): void {
    $books = Category::factory()->create(['name' => 'Books']);
    $toys = Category::factory()->create(['name' => 'Toys']);
    $cheap = Product::factory()->for($books)->create(['name' => 'Pocket Guide', 'price' => 900, 'is_active' => true]);
    $pricey = Product::factory()->for($books)->create(['name' => 'Atlas Guide', 'price' => 9900, 'is_active' => true]);
    Product::factory()->for($toys)->create(['name' => 'Guide Robot', 'price' => 5000]);
    Product::factory()->for($books)->inactive()->create(['name' => 'Old Guide']);

    getJson("/api/products?filter[category]={$books->id}&filter[is_active]=true&search=guide&sort=-price&include=category&fields[categories]=name")
        ->assertOk()
        ->assertJsonPath('data.*.id', [$pricey->id, $cheap->id])
        ->assertJsonPath('data.0.category', ['id' => $books->id, 'name' => 'Books'])
        ->assertJsonPath('meta.total', 2);
});

it('finds products by category name', function (): void {
    $product = Product::factory()->for(Category::factory()->create(['name' => 'Garden Tools']))->create();
    Product::factory()->count(3)->create();

    getJson('/api/products?search=garden')->assertJsonPath('data.*.id', [$product->id]);
});

it('does not run n+1 queries for included categories', function (): void {
    Product::factory()->count(20)->create();

    DB::enableQueryLog();
    getJson('/api/products?include=category&page[size]=20')->assertOk()->assertJsonCount(20, 'data');

    $selects = collect(DB::getQueryLog())->filter(fn (array $query): bool => str_starts_with((string) $query['query'], 'select') && ! str_contains((string) $query['query'], 'personal_access_tokens'));

    expect($selects)->toHaveCount(3);
});

it('creates a product with validation', function (): void {
    $category = Category::factory()->create();

    postJson('/api/products', ['name' => 'Lamp', 'price' => -5])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['slug', 'sku', 'category', 'price']);

    postJson('/api/products', ['name' => 'Lamp', 'slug' => 'lamp', 'sku' => 'LA-00001', 'category' => $category->id, 'price' => 4999])
        ->assertCreated()
        ->assertJsonPath('data.category', $category->id)
        ->assertJsonPath('data.stock', 0)
        ->assertJsonPath('data.is_active', true);
});

it('updates and deletes a product', function (): void {
    $product = Product::factory()->create(['stock' => 1]);

    patchJson("/api/products/{$product->id}", ['stock' => 42])->assertOk()->assertJsonPath('data.stock', 42);
    deleteJson("/api/products/{$product->id}")->assertNoContent();

    expect(Product::query()->find($product->id))->toBeNull()
        ->and(Product::withTrashed()->find($product->id))->not->toBeNull();
});
