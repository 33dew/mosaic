---
title: Tokens for mobile apps
description: Use the API from a native app or another backend with Sanctum tokens.
sidebar:
  order: 2
---

The panel uses the session, but the same API accepts Sanctum personal access tokens.

```php
Route::post('/tokens', function (Request $request) {
    $request->validate(['email' => 'required|email', 'password' => 'required', 'device' => 'required']);

    $user = User::where('email', $request->email)->first();

    if (! $user || ! Hash::check($request->password, $user->password)) {
        throw ValidationException::withMessages(['email' => __('auth.failed')]);
    }

    return ['token' => $user->createToken($request->device, ['orders:read'])->plainTextToken];
})->middleware('throttle:6,1');
```

Check token abilities in your Policies:

```php
public function viewAny(User $user): bool
{
    return $user->tokenCan('orders:read');
}
```

On a session request `tokenCan()` returns `true`, so the panel keeps working. On the client:

```ts
const client = createClient<MosaicResources>({
  baseUrl: "https://shop.example.com/api",
  headers: () => ({ Authorization: `Bearer ${token}` }),
});
```

The OpenAPI document declares the `bearerAuth` scheme, so generated clients in other languages work the same way.
