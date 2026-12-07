<?php

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Support\Facades\Notification;
use Inertia\Testing\AssertableInertia;
use PragmaRX\Google2FA\Google2FA;

use function Pest\Laravel\actingAs;
use function Pest\Laravel\assertAuthenticatedAs;
use function Pest\Laravel\assertGuest;
use function Pest\Laravel\deleteJson;
use function Pest\Laravel\get;
use function Pest\Laravel\getJson;
use function Pest\Laravel\postJson;
use function Pest\Laravel\putJson;
use function Pest\Laravel\withoutVite;

beforeEach(function (): void {
    withoutVite();
});

function totp(string $secret = 'JBSWY3DPEHPK3PXP'): string
{
    return (new Google2FA)->getCurrentOtp($secret);
}

it('renders the login page with the intended url', function (): void {
    get('/admin/users')->assertRedirect('/login');

    get('/login')
        ->assertOk()
        ->assertInertia(fn (AssertableInertia $page): AssertableInertia => $page
            ->component('auth/login')
            ->where('redirectTo', url('/admin/users'))
            ->where('status', null));
});

it('falls back to the admin panel after signing in', function (): void {
    get('/login')->assertInertia(fn (AssertableInertia $page): AssertableInertia => $page->where('redirectTo', '/admin'));
});

it('signs in with json', function (): void {
    $user = User::factory()->create();

    postJson('/login', ['email' => $user->email, 'password' => 'password'])
        ->assertOk()
        ->assertExactJson(['two_factor' => false]);

    assertAuthenticatedAs($user);
});

it('rejects wrong credentials and throttles attempts', function (): void {
    $user = User::factory()->create();

    postJson('/login', ['email' => $user->email, 'password' => 'wrong'])->assertUnprocessable()->assertJsonValidationErrors('email');

    foreach (range(1, 4) as $attempt) {
        postJson('/login', ['email' => $user->email, 'password' => 'wrong']);
    }

    postJson('/login', ['email' => $user->email, 'password' => 'password'])->assertTooManyRequests();
    assertGuest();
});

it('asks for a two factor code and signs in with it', function (): void {
    $user = User::factory()->withTwoFactor()->create();

    postJson('/login', ['email' => $user->email, 'password' => 'password'])->assertOk()->assertExactJson(['two_factor' => true]);
    assertGuest();

    get('/two-factor-challenge')->assertOk()->assertInertia(fn (AssertableInertia $page): AssertableInertia => $page->component('auth/two-factor-challenge'));

    postJson('/two-factor-challenge', ['code' => '000000'])->assertUnprocessable()->assertJsonValidationErrors('code');
    postJson('/two-factor-challenge', ['code' => totp()])->assertNoContent();

    assertAuthenticatedAs($user);
});

it('accepts a recovery code once', function (): void {
    $user = User::factory()->withTwoFactor()->create();

    postJson('/login', ['email' => $user->email, 'password' => 'password']);
    postJson('/two-factor-challenge', ['recovery_code' => 'recovery-one'])->assertNoContent();

    assertAuthenticatedAs($user);
    expect($user->fresh()?->recoveryCodes())->not->toContain('recovery-one');
});

it('sends a password reset link and resets the password', function (): void {
    Notification::fake();
    $user = User::factory()->create();

    get('/forgot-password')->assertInertia(fn (AssertableInertia $page): AssertableInertia => $page->component('auth/forgot-password'));
    postJson('/forgot-password', ['email' => $user->email])->assertOk()->assertJsonStructure(['message']);

    $token = '';
    Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use (&$token): bool {
        $token = $notification->token;

        return true;
    });

    get("/reset-password/{$token}?email={$user->email}")
        ->assertInertia(fn (AssertableInertia $page): AssertableInertia => $page
            ->component('auth/reset-password')
            ->where('token', $token)
            ->where('email', $user->email));

    postJson('/reset-password', ['token' => $token, 'email' => $user->email, 'password' => 'short', 'password_confirmation' => 'short'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('password');

    postJson('/reset-password', ['token' => $token, 'email' => $user->email, 'password' => 'new-password-1', 'password_confirmation' => 'new-password-1'])
        ->assertOk();

    postJson('/login', ['email' => $user->email, 'password' => 'new-password-1'])->assertOk();
});

it('turns on two factor authentication after confirming the password', function (): void {
    $user = User::factory()->create();
    actingAs($user);

    postJson('/user/two-factor-authentication')->assertStatus(423);

    get('/user/confirm-password')->assertInertia(fn (AssertableInertia $page): AssertableInertia => $page->component('auth/confirm-password'));
    postJson('/user/confirm-password', ['password' => 'wrong'])->assertUnprocessable();
    postJson('/user/confirm-password', ['password' => 'password'])->assertCreated();

    postJson('/user/two-factor-authentication')->assertOk();
    getJson('/user/two-factor-qr-code')->assertOk()->assertJsonStructure(['svg', 'url']);
    $secret = getJson('/user/two-factor-secret-key')->assertOk()->json('secretKey');

    expect($secret)->toBeString();

    postJson('/user/confirmed-two-factor-authentication', ['code' => '000000'])->assertUnprocessable();
    postJson('/user/confirmed-two-factor-authentication', ['code' => totp(is_string($secret) ? $secret : '')])->assertOk();

    getJson('/api/user')
        ->assertOk()
        ->assertJsonMissingPath('two_factor_secret')
        ->assertJsonMissingPath('two_factor_recovery_codes')
        ->assertJsonPath('two_factor_confirmed_at', fn (mixed $value): bool => is_string($value));
    getJson('/user/two-factor-recovery-codes')->assertOk()->assertJsonCount(8);

    deleteJson('/user/two-factor-authentication')->assertOk();
    expect($user->fresh()?->two_factor_confirmed_at)->toBeNull();
});

it('updates the password', function (): void {
    actingAs(User::factory()->create());

    putJson('/user/password', ['current_password' => 'wrong', 'password' => 'new-password-1', 'password_confirmation' => 'new-password-1'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('current_password');

    putJson('/user/password', ['current_password' => 'password', 'password' => 'new-password-1', 'password_confirmation' => 'new-password-1'])
        ->assertOk();
});

it('signs out with json', function (): void {
    actingAs(User::factory()->create());

    postJson('/logout')->assertNoContent();

    assertGuest();
});
