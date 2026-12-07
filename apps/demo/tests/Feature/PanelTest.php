<?php

use App\Models\Product;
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

it('redirects guests from both panels to the login page', function (): void {
    get('/admin')->assertRedirect('/login');
    get('/admin/products/1/edit')->assertRedirect('/login');
    get('/spa/products')->assertRedirect('/login');
});

it('renders the inertia panel with the schema of the current user for every panel path', function (string $path): void {
    actingAs(User::factory()->create());

    get($path)
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page): AssertableInertia => $page
            ->component('panel')
            ->has('schema.resources', 6)
            ->where('schema.resources.0.key', 'categories')
            ->where('schema.resources.0.abilities.create', true)
            ->has('auth.user.name'));
})->with(['/admin', '/admin/products', '/admin/products/1/edit']);

it('renders the spa shell with the api url', function (): void {
    actingAs(User::factory()->create());

    get('/spa/products/new')->assertOk()->assertSee('data-api="'.url('/api').'"', false);
});

it('serves the api to the panel through the session cookie', function (): void {
    actingAs(User::factory()->create(), 'web');
    Product::factory()->create();

    withHeader('Referer', config()->string('app.url'))->getJson('/api/products?abilities=1')
        ->assertOk()
        ->assertJsonPath('data.0._abilities.update', true);
});

it('keeps the api closed to guests', function (): void {
    getJson('/api/products')->assertUnauthorized();
});
