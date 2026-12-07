<?php

namespace App\Mosaic\Actions;

use App\Models\Product;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Fluent;
use Mosaic\Actions\Action;
use Mosaic\Actions\ActionResponse;

/**
 * @extends Action<Product>
 */
class PublishProducts extends Action
{
    /**
     * @param  Fluent<string, mixed>  $fields
     * @param  Collection<int, Product>  $models
     */
    public function handle(Fluent $fields, Collection $models): ActionResponse
    {
        $models->each(fn (Product $product): bool => $product->update([
            'is_active' => true,
            'published_at' => $product->published_at ?? now(),
        ]));

        return ActionResponse::message(trans_choice('{1} Published :count product.|[2,*] Published :count products.', $models->count()));
    }
}
