---
title: Multi-tenancy
description: Scope every resource to the current team, from the route or your own resolver.
sidebar:
  order: 2
---

Multi-tenancy is off by default. When enabled, every query of every resource is scoped to the current tenant: lists, records, writes, actions, exports, metrics, search, relations, includes, relation filters and foreign key validation.

## From a route parameter

```php
// config/mosaic.php
'tenancy' => [
    'enabled' => true,
    'model' => App\Models\Team::class,
    'column' => 'team_id',
    'route_parameter' => 'team',
],
```

Routes become `/api/{team}/posts`. The tenant is resolved with the model's `resolveRouteBinding`, so a custom route key (for example a slug) works. A missing tenant is a 404 and access requires `view` on the tenant's Policy (403 otherwise). `URL::defaults` is set for the parameter, so `route()` calls keep working.

## From your own resolver

```php
Mosaic::resolveTenantUsing(fn (Request $request): ?Model => $request->user()?->currentTeam);
```

Leave `route_parameter` as `null` to keep the routes without a tenant segment. `Mosaic::tenant()` returns the current tenant anywhere in the request.

## Scoping resources

By default a resource is scoped with `where(team_id = tenant key)`, and new records get the tenant assigned on the server, so clients cannot set it.

| Need | How |
| --- | --- |
| Another column | override `tenantColumn()` |
| Scope through a relation | override `scopeTenant(Builder $query, Model $tenant)`, e.g. `$query->whereHas('post', fn ($q) => $q->where('team_id', $tenant->getKey()))` |
| Custom assignment | override `assignTenant(Model $model, Model $tenant)` |
| A global resource | `public static bool $tenantScoped = false;` |

Resources are scoped unless they opt out, so a forgotten column fails with an SQL error instead of leaking data.

## OpenAPI and clients

The OpenAPI server URL contains the `{team}` variable. Give the client and the panel the tenant in `baseUrl` and `basePath`, e.g. `createClient({ baseUrl: "/api/acme" })`.
