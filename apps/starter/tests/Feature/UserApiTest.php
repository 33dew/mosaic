<?php

use App\Models\User;
use Illuminate\Support\Facades\Hash;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\deleteJson;
use function Pest\Laravel\getJson;
use function Pest\Laravel\patchJson;
use function Pest\Laravel\postJson;

beforeEach(function (): void {
    actingAs(User::factory()->create(['name' => 'Admin', 'email' => 'admin@example.com']));
});

it('lists users without passwords', function (): void {
    User::factory()->create(['name' => 'Ada']);

    getJson('/api/users?sort=name')
        ->assertOk()
        ->assertJsonPath('data.*.name', ['Ada', 'Admin'])
        ->assertJsonMissingPath('data.0.password');
});

it('creates a user with a hashed password', function (): void {
    postJson('/api/users', ['name' => 'Grace', 'email' => 'grace@example.com', 'password' => 'secret-password'])
        ->assertCreated()
        ->assertJsonMissingPath('data.password');

    expect(Hash::check('secret-password', User::query()->where('email', 'grace@example.com')->firstOrFail()->password))->toBeTrue();
});

it('validates new users', function (): void {
    postJson('/api/users', ['name' => '', 'email' => 'admin@example.com', 'password' => 'short'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['name', 'email', 'password']);
});

it('updates a user and keeps the password when it is not sent', function (): void {
    $user = User::factory()->create();
    $password = $user->password;

    patchJson("/api/users/{$user->id}", ['name' => 'Renamed'])->assertOk()->assertJsonPath('data.name', 'Renamed');

    expect($user->refresh()->password)->toBe($password);
});

it('does not let users delete themselves', function (): void {
    $other = User::factory()->create();

    $me = User::query()->where('email', 'admin@example.com')->firstOrFail();

    deleteJson("/api/users/{$me->id}")->assertForbidden();
    deleteJson("/api/users/{$other->id}")->assertNoContent();
});

it('rejects filters and sorts the resource does not declare', function (): void {
    getJson('/api/users?filter[password]=x')->assertStatus(400)->assertJsonValidationErrorFor('filter.password');
    getJson('/api/users?sort=password')->assertStatus(400)->assertJsonValidationErrorFor('sort');
});
