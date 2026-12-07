<?php

use App\Models\User;
use Laravel\Sanctum\Sanctum;

use function Pest\Laravel\getJson;

it('rejects unauthenticated requests to the user endpoint', function (): void {
    getJson('/api/user')->assertUnauthorized();
});

it('returns the authenticated user through sanctum', function (): void {
    $user = User::factory()->create();

    Sanctum::actingAs($user);

    getJson('/api/user')->assertOk()->assertJsonPath('email', $user->email);
});
