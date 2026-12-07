---
title: Authentication
description: Sign-in, password reset, two-factor authentication and the account page with Laravel Fortify.
sidebar:
  order: 3
---

Mosaic does not depend on an authentication package. The panel ships screens for [Laravel Fortify](https://laravel.com/docs/fortify), which you install in your app:

```sh
composer require laravel/fortify
php artisan fortify:install
```

Enable the features you need in `config/fortify.php`, for example `resetPasswords()`, `updatePasswords()` and `twoFactorAuthentication(['confirm' => true, 'confirmPassword' => true])`.

## Screens

| Component | Fortify view |
| --- | --- |
| `LoginPage` | `loginView`; shows the two-factor challenge inline when needed |
| `TwoFactorChallenge` | `twoFactorChallengeView` |
| `ForgotPasswordPage` | `requestPasswordResetLinkView` |
| `ResetPasswordPage` | `resetPasswordView` |
| `ConfirmPasswordPage` | `confirmPasswordView` |

With Inertia, render them from Fortify's view callbacks:

```php
Fortify::loginView(fn (Request $request) => Inertia::render('auth/login', [
    'status' => $request->session()->get('status'),
    'redirectTo' => $request->session()->get('url.intended', '/admin'),
]));
```

```tsx
import { createFortifyClient } from "@mosaickit/client";
import { LoginPage, xsrfHeaders } from "@mosaickit/react";

const fortify = createFortifyClient({ credentials: "same-origin", headers: () => xsrfHeaders() });

export default function Login({ status, redirectTo }: { status: string | null; redirectTo: string }) {
  return <LoginPage fortify={fortify} brand="Shop" status={status} redirectTo={redirectTo} />;
}
```

The forms send JSON, show 422 errors next to the fields and rate-limit errors (429) as a message. Every screen takes `labels` and `locale`.

## Account page

Pass the Fortify client to the panel:

```tsx
<MosaicPanel client={client} router={inertiaRouter} auth={{ client: fortify, loginUrl: "/login" }} />
```

The top bar then shows the user's name and a sign-out button, and `/-/account` offers the profile, a password change and two-factor authentication: QR code, setup key, confirmation code and recovery codes. When Fortify asks for a fresh password confirmation (423) the panel opens a confirmation dialog and retries. The user comes from `GET /api/user` (`userUrl` option of `createFortifyClient`).
