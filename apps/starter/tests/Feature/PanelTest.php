<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\get;
use function Pest\Laravel\getJson;
use function Pest\Laravel\withHeader;
use function Pest\Laravel\withoutVite;

beforeEach(function (): void {
    withoutVite();
});

it('redirects guests from the panel to the login page', function (): void {
    get('/admin')->assertRedirect('/login');
    get('/admin/users/1/edit')->assertRedirect('/login');
});

it('renders the panel with the schema of the current user for every panel path', function (string $path): void {
    actingAs(User::factory()->create());

    get($path)
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page): AssertableInertia => $page
            ->component('panel')
            ->has('schema.resources', 1)
            ->where('schema.resources.0.key', 'users')
            ->where('schema.resources.0.abilities.create', true)
            ->has('auth.user.name'));
})->with(['/admin', '/admin/users', '/admin/users/1/edit']);

it('serves the api to the panel through the session cookie', function (): void {
    actingAs(User::factory()->create(), 'web');

    withHeader('Referer', config()->string('app.url'))->getJson('/api/users?abilities=1')
        ->assertOk()
        ->assertJsonPath('data.0._abilities.delete', false);
});

it('keeps the api closed to guests', function (): void {
    getJson('/api/users')->assertUnauthorized();
});
