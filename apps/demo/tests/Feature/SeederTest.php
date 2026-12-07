<?php

use App\Models\Category;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;

use function Pest\Laravel\seed;

it('seeds the demo shop with consistent data', function (): void {
    seed();

    expect(User::query()->where('email', 'admin@example.com')->exists())->toBeTrue()
        ->and(Category::query()->count())->toBe(12)
        ->and(Product::query()->count())->toBe(250)
        ->and(Customer::query()->count())->toBe(150)
        ->and(Order::query()->count())->toBe(400);

    $order = Order::query()->with('items')->firstOrFail();

    expect($order->items)->not->toBeEmpty()
        ->and($order->total)->toBe($order->items->sum(fn ($item) => $item->quantity * $item->unit_price));
});
