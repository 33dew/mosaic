<?php

namespace App\Mosaic;

use App\Models\Category;
use Mosaic\Fields\HasMany;
use Mosaic\Fields\Id;
use Mosaic\Fields\Text;
use Mosaic\Fields\Textarea;
use Mosaic\Resource;

class CategoryResource extends Resource
{
    public static string $model = Category::class;

    public static string $title = 'name';

    public static ?string $defaultSort = 'name';

    public function fields(): array
    {
        return [
            Id::make(),
            Text::make('name')->required()->max(100)->searchable()->sortable(),
            Text::make('slug')->required()->max(120)->unique()->sortable()->filterable(),
            Textarea::make('description')->nullable()->max(2000)->hideFromIndex(),
            HasMany::make('products', ProductResource::class)->filterable(),
        ];
    }
}
