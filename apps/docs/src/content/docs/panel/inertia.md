---
title: Panel with Inertia
description: Embed the admin panel in a Laravel app with Inertia and the web session.
sidebar:
  order: 1
---

In the Inertia mode the panel lives inside your Laravel app, under `/admin` for example, and uses the normal web session. Inertia delivers the page and the schema; the data still goes through the public API with Sanctum's SPA authentication.

## Backend

Enable Sanctum's stateful API so the panel's `fetch` calls are authenticated by the session cookie:

```php
// bootstrap/app.php
->withMiddleware(function (Middleware $middleware): void {
    $middleware->statefulApi();
})
```

Render the panel with the schema of the current user for every path under `/admin`:

```php
use Inertia\Inertia;
use Mosaic\Schema\SchemaBuilder;

Route::middleware('auth')->get('/admin/{path?}', function (Request $request, SchemaBuilder $schema) {
    return Inertia::render('panel', [
        'schema' => SchemaBuilder::toArray($schema->forRequest($request)),
    ]);
})->where('path', '.*');
```

## Frontend

```tsx
// resources/js/pages/panel.tsx
import type { MosaicSchema } from "@mosaickit/client";
import { createClient } from "@mosaickit/client";
import { MosaicPanel, xsrfHeaders } from "@mosaickit/react";
import { inertiaRouter } from "@mosaickit/react/inertia";

const client = createClient({
  baseUrl: "/api",
  credentials: "same-origin",
  headers: () => xsrfHeaders(),
});

export default function Panel({ schema }: { schema: MosaicSchema }) {
  return (
    <MosaicPanel
      client={client}
      router={inertiaRouter}
      schema={schema}
      basePath="/admin"
      title="Shop"
    />
  );
}
```

`inertiaRouter` navigates with `router.visit` and `preserveState`, so list state and the query cache survive navigation. `xsrfHeaders()` reads Laravel's `XSRF-TOKEN` cookie.

## Pages

| Path under `basePath` | Page |
| --- | --- |
| `/` | dashboard with metrics marked `onDashboard()` and the resource list |
| `/{resource}` | list with filters, search, sort, column picker, bulk actions, export and metrics |
| `/{resource}/new` | create form |
| `/{resource}/{id}` | details, actions and to-many relations with attach and detach |
| `/{resource}/{id}/edit` | edit form |
| `/-/account` | account page, when `auth` is set |
