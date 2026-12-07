<?php

use App\Models\Category;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\Tag;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\putJson;

beforeEach(function (): void {
    Sanctum::actingAs(User::factory()->create());
});

it('lists products of a category with filters', function (): void {
    $category = Category::factory()->create();
    $cheap = Product::factory()->for($category)->create(['price' => 500]);
    Product::factory()->for($category)->create(['price' => 90_000]);
    Product::factory()->create(['price' => 500]);

    getJson("/api/categories/{$category->id}/products?filter[price][lte]=1000")
        ->assertOk()
        ->assertJsonPath('data.*.id', [$cheap->id])
        ->assertJsonPath('meta.total', 1);
});

it('lists the items of an order with the product included', function (): void {
    $order = Order::factory()->create();
    $product = Product::factory()->create(['name' => 'Desk lamp']);
    $item = $order->items()->create(['product_id' => $product->id, 'quantity' => 2, 'unit_price' => 1500]);

    getJson("/api/orders/{$order->id}/items?include=product")
        ->assertOk()
        ->assertJsonPath('data.0.id', $item->id)
        ->assertJsonPath('data.0.product.name', 'Desk lamp');
});

it('filters customers by their orders', function (): void {
    $buyer = Customer::factory()->has(Order::factory())->create();
    Customer::factory()->create();

    getJson('/api/customers?filter[orders][null]=false')->assertOk()->assertJsonPath('data.*.id', [$buyer->id]);
});

it('attaches, syncs and detaches product tags', function (): void {
    $product = Product::factory()->create();
    [$sale, $new, $eco] = Tag::factory()->count(3)->create()->all();

    postJson("/api/products/{$product->id}/tags", ['ids' => [$sale->id, $new->id]])
        ->assertOk()
        ->assertJsonPath('data.attached', [$sale->id, $new->id]);

    putJson("/api/products/{$product->id}/tags", ['ids' => [$new->id, $eco->id]])
        ->assertOk()
        ->assertJsonPath('data.attached', [$eco->id])
        ->assertJsonPath('data.detached', [$sale->id]);

    deleteJson("/api/products/{$product->id}/tags", ['ids' => [$new->id]])->assertOk();

    expect($product->tags()->pluck('tags.id')->all())->toBe([$eco->id]);

    postJson("/api/products/{$product->id}/tags", ['ids' => [999]])->assertJsonValidationErrors(['ids']);
    getJson("/api/products/{$product->id}/orderItems")->assertOk()->assertJsonCount(0, 'data');
});

it('only allows attaching to many to many relations', function (): void {
    $order = Order::factory()->create();

    postJson("/api/orders/{$order->id}/items", ['ids' => [1]])->assertNotFound();
});
