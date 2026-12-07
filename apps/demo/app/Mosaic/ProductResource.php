<?php

namespace App\Mosaic;

use App\Models\Product;
use App\Mosaic\Actions\PublishProducts;
use Illuminate\Database\Eloquent\Builder;
use Mosaic\Fields\BelongsTo;
use Mosaic\Fields\BelongsToMany;
use Mosaic\Fields\Boolean;
use Mosaic\Fields\DateTime;
use Mosaic\Fields\HasMany;
use Mosaic\Fields\Id;
use Mosaic\Fields\Image;
use Mosaic\Fields\Markdown;
use Mosaic\Fields\Money;
use Mosaic\Fields\Number;
use Mosaic\Fields\Text;
use Mosaic\Metrics\Value;
use Mosaic\Resource;

class ProductResource extends Resource
{
    public static string $model = Product::class;

    public static string $title = 'name';

    public function fields(): array
    {
        return [
            Id::make(),
            Text::make('name')->required()->max(200)->searchable()->sortable(),
            Text::make('slug')->required()->max(220)->unique()->hideFromIndex(),
            Text::make('sku', 'SKU')->required()->max(32)->unique()->searchable()->sortable()->filterable(),
            BelongsTo::make('category', CategoryResource::class)->required()->filterable()->searchable(),
            Markdown::make('description')->nullable()->hideFromIndex(),
            Money::make('price')->currency('EUR')->required()->min(0)->sortable()->filterable(),
            Number::make('stock')->integer()->min(0)->sortable()->filterable()->default(0),
            Boolean::make('is_active', 'Active')->filterable()->default(true),
            DateTime::make('published_at')->nullable()->sortable()->filterable(),
            Image::make('image_path', 'Image')->directory('products')->nullable()->maxSize(2048)->filterable(),
            BelongsToMany::make('tags', TagResource::class)->filterable(),
            HasMany::make('orderItems', OrderItemResource::class, 'Order items'),
        ];
    }

    public function metrics(): array
    {
        return [
            Value::make('low-stock', 'Low stock')->count()->query(fn (Builder $query): Builder => $query->where('stock', '<', 10))->onDashboard(),
            Value::make('average-price', 'Average price')->average('price')->divideBy(100)->format('currency:EUR'),
        ];
    }

    public function actions(): array
    {
        return [
            PublishProducts::make()->bulk(),
        ];
    }
}
