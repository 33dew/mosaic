<?php

use App\Models\User;
use Laravel\Sanctum\Sanctum;

use function Pest\Laravel\getJson;

it('exposes the public health endpoint', function (): void {
    getJson('/api/mosaic/health')->assertOk()->assertJsonPath('data.status', 'ok');
});

it('protects the schema and resources with sanctum', function (): void {
    getJson('/api/mosaic/schema')->assertUnauthorized();
    getJson('/api/products')->assertUnauthorized();
});

it('lists discovered resources in the schema', function (): void {
    Sanctum::actingAs(User::factory()->create());

    $keys = getJson('/api/mosaic/schema')->assertOk()->json('data.resources.*.key');

    expect($keys)->toEqualCanonicalizing(['categories', 'customers', 'order-items', 'orders', 'products', 'tags']);
});
