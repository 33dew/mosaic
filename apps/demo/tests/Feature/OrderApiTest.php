<?php

use App\Enums\OrderStatus;
use App\Models\Customer;
use App\Models\Order;
use App\Models\User;
use Laravel\Sanctum\Sanctum;

use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;

beforeEach(function (): void {
    Sanctum::actingAs(User::factory()->create());
});

it('sorts orders by placement date by default and filters by status', function (): void {
    $old = Order::factory()->status(OrderStatus::Paid)->create(['placed_at' => now()->subDays(3)]);
    $new = Order::factory()->status(OrderStatus::Paid)->create(['placed_at' => now()->subDay()]);
    Order::factory()->status(OrderStatus::Cancelled)->create();

    getJson('/api/orders?filter[status]=paid')->assertOk()->assertJsonPath('data.*.id', [$new->id, $old->id]);
});

it('paginates orders with a cursor', function (): void {
    Order::factory()->count(5)->create();

    $first = getJson('/api/orders?page[size]=3&page[cursor]=')->assertOk()->assertJsonCount(3, 'data');
    $cursor = $first->json('meta.next_cursor');

    expect($cursor)->toBeString();

    getJson('/api/orders?page[size]=3&page[cursor]='.(is_string($cursor) ? $cursor : ''))->assertOk()->assertJsonCount(2, 'data');
});

it('keeps the computed total readonly', function (): void {
    $order = Order::factory()->status(OrderStatus::Pending)->create(['total' => 1000]);

    patchJson("/api/orders/{$order->id}", ['total' => 1, 'notes' => 'Leave at the door'])
        ->assertOk()
        ->assertJsonPath('data.total', 1000)
        ->assertJsonPath('data.notes', 'Leave at the door');
});

it('creates an order with a default status', function (): void {
    $customer = Customer::factory()->create();

    postJson('/api/orders', ['number' => 'ORD-1', 'customer' => $customer->id, 'placed_at' => '2026-12-01T10:00:00Z'])
        ->assertCreated()
        ->assertJsonPath('data.status', 'pending')
        ->assertJsonPath('data.placed_at', '2026-12-01T10:00:00Z');
});

it('applies the order policy', function (): void {
    $delivered = Order::factory()->status(OrderStatus::Delivered)->create();
    $pending = Order::factory()->status(OrderStatus::Pending)->create();

    patchJson("/api/orders/{$delivered->id}", ['notes' => 'x'])->assertForbidden();
    deleteJson("/api/orders/{$delivered->id}")->assertForbidden();
    deleteJson("/api/orders/{$pending->id}")->assertNoContent();
});

it('rejects unknown query parameters values', function (): void {
    getJson('/api/orders?sort=secret&filter[notes]=x&page[size]=500')
        ->assertStatus(400)
        ->assertJsonValidationErrors(['sort', 'filter.notes', 'page.size'], 'errors');
});

it('reports revenue in euros and orders by status for the dashboard', function (): void {
    Order::factory()->status(OrderStatus::Paid)->create(['total' => 12_550, 'placed_at' => now()->subDays(2)]);
    Order::factory()->status(OrderStatus::Paid)->create(['total' => 4_000, 'placed_at' => now()->subDays(40)]);
    Order::factory()->status(OrderStatus::Cancelled)->create(['total' => 1_000, 'placed_at' => now()->subDays(400)]);

    getJson('/api/orders/metrics/revenue')
        ->assertOk()
        ->assertExactJson(['data' => ['type' => 'value', 'range' => 30, 'value' => 125.5, 'previous' => 40]]);

    getJson('/api/orders/metrics/orders-by-status')
        ->assertOk()
        ->assertJsonPath('data.items.0', ['key' => 'paid', 'label' => 'Paid', 'value' => 2]);

    getJson('/api/orders/metrics/orders-per-day?range=7')->assertStatus(400)->assertJsonValidationErrors('range');
});
