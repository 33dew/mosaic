<?php

namespace App\Mosaic;

use App\Models\User;
use Mosaic\Fields\DateTime;
use Mosaic\Fields\Email;
use Mosaic\Fields\Id;
use Mosaic\Fields\Password;
use Mosaic\Fields\Text;
use Mosaic\Resource;

class UserResource extends Resource
{
    public static string $model = User::class;

    public static string $title = 'name';

    public static ?string $defaultSort = 'name';

    public function fields(): array
    {
        return [
            Id::make(),
            Text::make('name')->required()->max(255)->searchable()->sortable(),
            Email::make('email')->required()->max(255)->unique()->searchable()->sortable()->filterable(),
            Password::make('password')->required()->min(8)->max(255),
            DateTime::make('created_at')->readonly()->sortable()->filterable(),
        ];
    }
}
