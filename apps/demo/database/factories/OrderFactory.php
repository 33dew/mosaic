<?php

namespace Database\Factories;

use App\Enums\OrderStatus;
use App\Models\Customer;
use App\Models\Order;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Order>
 */
class OrderFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'customer_id' => Customer::factory(),
            'number' => 'ORD-'.Str::upper(fake()->unique()->bothify('########')),
            'status' => fake()->randomElement(OrderStatus::cases()),
            'total' => 0,
            'notes' => fake()->optional(0.2)->sentence(),
            'placed_at' => fake()->dateTimeBetween('-1 year'),
        ];
    }

    public function status(OrderStatus $status): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => $status,
        ]);
    }
}
