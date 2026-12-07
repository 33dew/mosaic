<?php

namespace App\Mosaic;

use App\Enums\OrderStatus;
use App\Models\Order;
use App\Mosaic\Actions\CancelOrder;
use App\Mosaic\Actions\MarkOrdersShipped;
use Illuminate\Http\Request;
use Mosaic\Fields\BelongsTo;
use Mosaic\Fields\DateTime;
use Mosaic\Fields\Enum;
use Mosaic\Fields\HasMany;
use Mosaic\Fields\Id;
use Mosaic\Fields\Money;
use Mosaic\Fields\Text;
use Mosaic\Fields\Textarea;
use Mosaic\Metrics\Partition;
use Mosaic\Metrics\Trend;
use Mosaic\Metrics\Value;
use Mosaic\Resource;

class OrderResource extends Resource
{
    public static string $model = Order::class;

    public static string $title = 'number';

    public static ?string $defaultSort = '-placed_at';

    public function fields(): array
    {
        return [
            Id::make(),
            Text::make('number')->required()->max(32)->unique()->searchable()->sortable(),
            BelongsTo::make('customer', CustomerResource::class)->required()->filterable()->searchable(),
            Enum::make('status', OrderStatus::class)->required()->filterable()->default(OrderStatus::Pending->value),
            Money::make('total')->currency('EUR')->readonly()->sortable()->filterable(),
            Textarea::make('notes')->nullable()->max(2000)->hideFromIndex(),
            DateTime::make('placed_at')->required()->sortable()->filterable(),
            HasMany::make('items', OrderItemResource::class),
        ];
    }

    public function metrics(): array
    {
        return [
            Value::make('revenue')->sum('total')->divideBy(100)->dateColumn('placed_at')->format('currency:EUR')->onDashboard(),
            Value::make('orders')->count()->dateColumn('placed_at')->onDashboard(),
            Trend::make('orders-per-day', 'Orders per day')->count()->dateColumn('placed_at')->ranges([30, 90])->onDashboard(),
            Partition::make('orders-by-status', 'Orders by status')->count()->groupBy('status')->onDashboard(),
        ];
    }

    public function actions(): array
    {
        return [
            MarkOrdersShipped::make()
                ->bulk()
                ->canRun(fn (Request $request, Order $order): bool => $order->status === OrderStatus::Paid),
            CancelOrder::make()
                ->confirm('Cancel this order? The customer will not be charged.')
                ->canRun(fn (Request $request, Order $order): bool => in_array($order->status, [OrderStatus::Pending, OrderStatus::Paid], true)),
        ];
    }
}
