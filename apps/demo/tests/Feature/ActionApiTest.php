<?php

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

use function Pest\Laravel\postJson;

beforeEach(function (): void {
    Sanctum::actingAs(User::factory()->create());
});

it('publishes selected products', function (): void {
    $products = Product::factory()->count(2)->create(['is_active' => false, 'published_at' => null]);

    postJson('/api/products/actions/publish-products', ['ids' => $products->modelKeys()])
        ->assertOk()
        ->assertJsonPath('data.message', 'Published 2 products.');

    $products->each(function (Product $product): void {
        $product->refresh();

        expect($product->is_active)->toBeTrue()
            ->and($product->published_at)->not->toBeNull();
    });
});

it('ships only paid orders', function (): void {
    $paid = Order::factory()->status(OrderStatus::Paid)->create();
    $pending = Order::factory()->status(OrderStatus::Pending)->create();

    postJson('/api/orders/actions/mark-orders-shipped', ['ids' => [$paid->id, $pending->id]])->assertForbidden();
    postJson('/api/orders/actions/mark-orders-shipped', ['ids' => [$paid->id]])
        ->assertOk()
        ->assertJsonPath('data.message', 'Marked 1 order as shipped.');

    expect($paid->fresh()?->status)->toBe(OrderStatus::Shipped)
        ->and($pending->fresh()?->status)->toBe(OrderStatus::Pending);
});

it('cancels an order with a reason', function (): void {
    $order = Order::factory()->status(OrderStatus::Paid)->create(['notes' => null]);

    postJson("/api/orders/{$order->id}/actions/cancel-order")->assertJsonValidationErrors(['fields.reason']);
    postJson("/api/orders/{$order->id}/actions/cancel-order", ['fields' => ['reason' => 'Out of stock']])
        ->assertOk()
        ->assertExactJson(['data' => ['type' => 'danger', 'message' => 'The order has been cancelled.']]);

    $order->refresh();

    expect($order->status)->toBe(OrderStatus::Cancelled)
        ->and($order->notes)->toBe('Cancelled: Out of stock');

    postJson("/api/orders/{$order->id}/actions/cancel-order", ['fields' => ['reason' => 'Again']])->assertForbidden();
    postJson('/api/orders/actions/cancel-order', ['ids' => [$order->id]])->assertNotFound();
});
