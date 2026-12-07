<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\from;
use function Pest\Laravel\get;
use function Pest\Laravel\getJson;
use function Pest\Laravel\post;
use function Pest\Laravel\postJson;
use function Pest\Laravel\withoutVite;

beforeEach(function (): void {
    withoutVite();
});

it('switches the panel language and keeps it in the session', function (): void {
    actingAs(User::factory()->create());

    from('/admin/products')->post('/locale', ['locale' => 'pl'])->assertRedirect('/admin/products');

    get('/admin')
        ->assertOk()
        ->assertSee('<html lang="pl">', false)
        ->assertInertia(fn (AssertableInertia $page): AssertableInertia => $page
            ->component('panel')
            ->where('locale', 'pl')
            ->where('locales', ['en', 'pl'])
            ->where('schema.resources.0.label', 'Kategorie')
            ->where('schema.resources.0.singular_label', 'Kategoria'));
});

it('rejects languages the demo does not support', function (): void {
    postJson('/locale', ['locale' => 'de'])->assertUnprocessable()->assertJsonValidationErrors('locale');

    get('/login')->assertSee('<html lang="en">', false);
});

it('answers the api in the language of the Accept-Language header', function (): void {
    actingAs(User::factory()->create());

    getJson('/api/mosaic/schema', ['Accept-Language' => 'pl-PL'])
        ->assertOk()
        ->assertJsonPath('data.resources.0.label', 'Kategorie');

    getJson('/api/products?sort=description', ['Accept-Language' => 'pl'])
        ->assertStatus(400)
        ->assertJsonPath('message', 'Parametry zapytania są nieprawidłowe.');

    postJson('/api/products', [], ['Accept-Language' => 'pl'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.name.0', 'Pole nazwa jest wymagane.');
});

it('signs in with Polish error messages', function (): void {
    post('/locale', ['locale' => 'pl']);

    postJson('/login', ['email' => 'nobody@example.com', 'password' => 'wrong'])
        ->assertUnprocessable()
        ->assertJsonPath('errors.email.0', 'Nieprawidłowy e-mail lub hasło.');
});
