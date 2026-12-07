<?php

namespace App\Mosaic;

use App\Models\Customer;
use Mosaic\Fields\Email;
use Mosaic\Fields\HasMany;
use Mosaic\Fields\Id;
use Mosaic\Fields\Text;
use Mosaic\Resource;

class CustomerResource extends Resource
{
    public static string $model = Customer::class;

    public static string $title = 'name';

    public static ?string $defaultSort = 'name';

    public function fields(): array
    {
        return [
            Id::make(),
            Text::make('name')->required()->max(100)->searchable()->sortable(),
            Email::make('email')->required()->max(150)->unique()->searchable(),
            Text::make('phone')->nullable()->max(30),
            Text::make('city')->required()->max(100)->searchable()->sortable()->filterable(),
            Text::make('country')->required()->rules('size:2', 'alpha:ascii', 'uppercase')->sortable()->filterable(),
            HasMany::make('orders', OrderResource::class)->filterable(),
        ];
    }
}
