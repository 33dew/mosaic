<?php

namespace App\Mosaic;

use App\Models\Tag;
use Mosaic\Fields\BelongsToMany;
use Mosaic\Fields\Id;
use Mosaic\Fields\Text;
use Mosaic\Resource;

class TagResource extends Resource
{
    public static string $model = Tag::class;

    public static string $title = 'name';

    public static ?string $defaultSort = 'name';

    public function fields(): array
    {
        return [
            Id::make(),
            Text::make('name')->required()->max(50)->searchable()->sortable(),
            Text::make('slug')->required()->max(60)->unique()->filterable(),
            BelongsToMany::make('products', ProductResource::class),
        ];
    }
}
