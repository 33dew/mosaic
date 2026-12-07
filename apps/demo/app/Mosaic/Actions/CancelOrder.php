<?php

namespace App\Mosaic\Actions;

use App\Enums\OrderStatus;
use App\Models\Order;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Fluent;
use Mosaic\Actions\Action;
use Mosaic\Actions\ActionResponse;
use Mosaic\Fields\Textarea;

/**
 * @extends Action<Order>
 */
class CancelOrder extends Action
{
    public function fields(): array
    {
        return [
            Textarea::make('reason')->required()->max(500),
        ];
    }

    /**
     * @param  Fluent<string, mixed>  $fields
     * @param  Collection<int, Order>  $models
     */
    public function handle(Fluent $fields, Collection $models): ActionResponse
    {
        $reason = $fields->string('reason')->trim()->toString();

        $models->each(fn (Order $order): bool => $order->update([
            'status' => OrderStatus::Cancelled,
            'notes' => trim(($order->notes ?? '')."\n\nCancelled: {$reason}"),
        ]));

        return ActionResponse::danger(__('The order has been cancelled.'));
    }
}
