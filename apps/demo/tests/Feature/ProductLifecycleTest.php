<?php

use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;

use function Pest\Laravel\deleteJson;
use function Pest\Laravel\get;
use function Pest\Laravel\getJson;
use function Pest\Laravel\post;
use function Pest\Laravel\postJson;

beforeEach(function (): void {
    Storage::fake('public');
    Sanctum::actingAs(User::factory()->create());
});

it('uploads a product image', function (): void {
    $product = Product::factory()->create();

    post("/api/products/{$product->id}", ['_method' => 'PATCH', 'image_path' => UploadedFile::fake()->image('lamp.jpg')], ['Accept' => 'application/json'])
        ->assertOk()
        ->assertJsonPath('data.image_path.path', fn (string $path): bool => str_starts_with($path, 'products/'));

    Storage::disk('public')->assertExists((string) $product->fresh()?->image_path);
});

it('trashes, restores and force deletes products', function (): void {
    $product = Product::factory()->create();

    deleteJson("/api/products/{$product->id}")->assertNoContent();
    getJson('/api/products?filter[trashed]=only')->assertJsonPath('data.*.id', [$product->id]);

    postJson("/api/products/{$product->id}/restore")->assertOk();
    expect($product->fresh()?->trashed())->toBeFalse();

    deleteJson("/api/products/{$product->id}")->assertNoContent();
    deleteJson("/api/products/{$product->id}/force")->assertNoContent();
    expect(Product::withTrashed()->find($product->id))->toBeNull();
});

it('keeps ordered products from being force deleted', function (): void {
    $product = Product::factory()->create();
    Order::factory()->create()->items()->create(['product_id' => $product->id, 'quantity' => 1, 'unit_price' => 100]);
    $product->delete();

    deleteJson("/api/products/{$product->id}/force")->assertForbidden();
});

it('exports products as csv', function (): void {
    Product::factory()->create(['name' => 'Desk lamp', 'sku' => 'DL-1', 'price' => 1500]);

    $csv = (string) get('/api/products/export.csv?fields[products]=name,sku,price')
        ->assertOk()
        ->assertHeader('Content-Type', 'text/csv; charset=UTF-8')
        ->streamedContent();

    expect($csv)->toBe("Name,SKU,Price\n\"Desk lamp\",DL-1,15.00\n");
});
