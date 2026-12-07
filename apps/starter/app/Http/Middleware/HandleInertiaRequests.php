<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;
use Override;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'admin';

    /**
     * @return array<string, mixed>
     */
    #[Override]
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'locale' => app()->getLocale(),
            'locales' => config()->array('mosaic.locales'),
            'auth' => ['user' => $user === null ? null : ['name' => $user->name, 'email' => $user->email]],
        ];
    }
}
