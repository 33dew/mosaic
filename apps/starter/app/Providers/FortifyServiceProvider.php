<?php

namespace App\Providers;

use App\Actions\Fortify\ResetUserPassword;
use App\Actions\Fortify\UpdateUserPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Laravel\Fortify\Fortify;

class FortifyServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        Fortify::resetUserPasswordsUsing(ResetUserPassword::class);
        Fortify::updateUserPasswordsUsing(UpdateUserPassword::class);

        Fortify::loginView(fn (Request $request): Response => Inertia::render('auth/login', [
            'status' => $request->session()->get('status'),
            'redirectTo' => $this->intended($request),
        ]));
        Fortify::twoFactorChallengeView(fn (Request $request): Response => Inertia::render('auth/two-factor-challenge', [
            'redirectTo' => $this->intended($request),
        ]));
        Fortify::requestPasswordResetLinkView(fn (Request $request): Response => Inertia::render('auth/forgot-password', [
            'status' => $request->session()->get('status'),
        ]));
        Fortify::resetPasswordView(fn (Request $request): Response => Inertia::render('auth/reset-password', [
            'token' => $request->route('token'),
            'email' => $request->query('email'),
        ]));
        Fortify::confirmPasswordView(fn (Request $request): Response => Inertia::render('auth/confirm-password', [
            'redirectTo' => $this->intended($request),
        ]));

        RateLimiter::for('login', function (Request $request): Limit {
            $email = $request->input(Fortify::username());
            $key = Str::transliterate(Str::lower(is_string($email) ? $email : '').'|'.$request->ip());

            return Limit::perMinute(5)->by($key);
        });

        RateLimiter::for('two-factor', function (Request $request): Limit {
            $id = $request->session()->get('login.id');

            return Limit::perMinute(5)->by(is_scalar($id) ? (string) $id : $request->ip() ?? '');
        });
    }

    private function intended(Request $request): string
    {
        $url = $request->session()->get('url.intended');

        return is_string($url) ? $url : config()->string('fortify.home');
    }
}
