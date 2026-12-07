<?php

namespace App\Mosaic\Actions;

use App\Enums\OrderStatus;
use App\Models\Order;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Fluent;
use Mosaic\Actions\Action;
use Mosaic\Actions\ActionResponse;

/**
 * @extends Action<Order>
 */
class MarkOrdersShipped extends Action
{
    /**
     * @param  Fluent<string, mixed>  $fields
     * @param  Collection<int, Order>  $models
     */
    public function handle(Fluent $fields, Collection $models): ActionResponse
    {
        $models->each(fn (Order $order): bool => $order->update(['status' => OrderStatus::Shipped]));

        return ActionResponse::message(trans_choice('{1} Marked :count order as shipped.|[2,*] Marked :count orders as shipped.', $models->count()));
    }
}
