<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Customer;
use App\Models\Order;
use App\Models\Product;
use App\Models\Tag;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    public function run(): void
    {
        User::factory()->create([
            'name' => 'Admin',
            'email' => 'admin@example.com',
        ]);

        $categories = Category::factory()->count(12)->create();
        $tags = Tag::factory()->count(20)->create();

        $products = Product::factory()
            ->count(250)
            ->recycle($categories)
            ->create()
            ->each(fn (Product $product) => $product->tags()->attach(
                $tags->random(fake()->numberBetween(0, 4))->pluck('id'),
            ));

        $customers = Customer::factory()->count(150)->create();

        Order::factory()
            ->count(400)
            ->recycle($customers)
            ->create()
            ->each(function (Order $order) use ($products): void {
                $items = $products->random(fake()->numberBetween(1, 5))->map(fn (Product $product) => [
                    'product_id' => $product->id,
                    'quantity' => fake()->numberBetween(1, 5),
                    'unit_price' => $product->price,
                ]);

                $order->items()->createMany($items->all());
                $order->update(['total' => $items->sum(fn (array $item) => $item['quantity'] * $item['unit_price'])]);
            });
    }
}
