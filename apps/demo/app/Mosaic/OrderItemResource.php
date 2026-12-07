<?php

namespace App\Mosaic;

use App\Models\OrderItem;
use Mosaic\Fields\BelongsTo;
use Mosaic\Fields\Id;
use Mosaic\Fields\Money;
use Mosaic\Fields\Number;
use Mosaic\Resource;

class OrderItemResource extends Resource
{
    public static ?string $defaultSort = 'id';

    public static string $model = OrderItem::class;

    public function fields(): array
    {
        return [
            Id::make(),
            BelongsTo::make('order', OrderResource::class)->required()->filterable(),
            BelongsTo::make('product', ProductResource::class)->required()->filterable(),
            Number::make('quantity')->integer()->required()->min(1)->sortable(),
            Money::make('unit_price')->currency('EUR')->required()->min(0)->sortable(),
        ];
    }
}
