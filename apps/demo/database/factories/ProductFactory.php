<?php

namespace Database\Factories;

use App\Models\Category;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $name = Str::title(fake()->word().' '.fake()->word().' '.fake()->word());
        $sku = Str::upper(fake()->unique()->bothify('??-#####'));

        return [
            'category_id' => Category::factory(),
            'name' => $name,
            'slug' => Str::slug($name.' '.$sku),
            'sku' => $sku,
            'description' => fake()->optional(0.8)->paragraphs(2, true),
            'price' => fake()->numberBetween(499, 199_999),
            'stock' => fake()->numberBetween(0, 500),
            'is_active' => fake()->boolean(85),
            'published_at' => fake()->optional(0.9)->dateTimeBetween('-2 years'),
        ];
    }

    public function inactive(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_active' => false,
        ]);
    }
}
