---
title: Configuration
description: Every option of config/mosaic.php.
sidebar:
  order: 4
---

```php
return [
    'prefix' => 'api',
    'middleware' => ['api', 'auth:sanctum'],
    'health_middleware' => ['api'],
    'resources' => [],
    'discover' => [
        'path' => 'app/Mosaic',
        'namespace' => 'App\\Mosaic',
    ],
    'locales' => [],
    'tenancy' => [
        'enabled' => false,
        'model' => null,
        'column' => 'team_id',
        'route_parameter' => null,
    ],
    'authorization' => [
        'require_policy' => true,
    ],
    'pagination' => [
        'default_size' => 25,
        'max_size' => 100,
    ],
    'search' => [
        'max_length' => 100,
        'global_limit' => 5,
    ],
    'relations' => [
        'max_ids' => 500,
    ],
    'actions' => [
        'max_records' => 500,
    ],
    'export' => [
        'max_records' => 10000,
    ],
    'files' => [
        'disk' => 'public',
    ],
    'openapi' => [
        'enabled' => true,
        'title' => null,
        'version' => '1.0.0',
    ],
];
```

| Key | Meaning |
| --- | --- |
| `prefix` | URL prefix of every Mosaic route |
| `middleware` | Middleware of resource, schema, search and OpenAPI routes |
| `health_middleware` | Middleware of `GET /mosaic/health`, public by default |
| `resources` | Resource classes registered explicitly |
| `discover` | Directory and namespace scanned for resources; `null` turns discovery off |
| `locales` | Languages the API may switch to from `Accept-Language`; empty keeps the app locale. See [Localization](../../advanced/localization/) |
| `tenancy` | Multi-tenancy, off by default. See [Multi-tenancy](../../advanced/multi-tenancy/) |
| `authorization.require_policy` | Deny requests for models without a Policy. Set to `false` only on purpose |
| `pagination.default_size` / `max_size` | Default and largest `page[size]` |
| `search.max_length` | Longest accepted `search` term |
| `search.global_limit` | Results per resource in the global search |
| `relations.max_ids` | Most ids in one attach, detach or sync request |
| `actions.max_records` | Most records in one bulk action |
| `export.max_records` | Most rows in one CSV export |
| `files.disk` | Default disk of `File` and `Image` fields |
| `openapi.enabled` | Serve `GET /mosaic/openapi.json` |
| `openapi.title` / `version` | Title (defaults to the app name) and version of the document |

## Registering resources

Any combination of the following works:

```php
// config/mosaic.php
'resources' => [App\Admin\PostResource::class],

// a service provider, in register() or boot()
Mosaic::resources([PostResource::class, TagResource::class]);
Mosaic::resourcesIn(app_path('Admin'), 'App\\Admin');
```

Routes are registered after the application has booted, so resources added in any provider's `boot()` are included, and `php artisan route:cache` works.
