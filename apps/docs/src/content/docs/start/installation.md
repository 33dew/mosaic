---
title: Installation
description: Install the Laravel package, the TypeScript client and the panel.
sidebar:
  order: 2
---

## Laravel package

```sh
composer require mosaickit/laravel
```

The service provider is discovered automatically. Publish the config file if you want to change the defaults:

```sh
php artisan vendor:publish --tag=mosaic-config
```

Other publish tags: `mosaic-lang` (translations of API messages) and `mosaic-stubs` (the template used by `make:mosaic-resource`).

The API routes use `['api', 'auth:sanctum']` by default, so install [Sanctum](https://laravel.com/docs/sanctum) if the app does not have it yet:

```sh
php artisan install:api
```

## TypeScript client

```sh
npm install @mosaickit/client
```

The client has no runtime dependencies. For the React hooks also install TanStack Query:

```sh
npm install @tanstack/react-query
```

## Panel

```sh
npm install @mosaickit/react @mosaickit/client @tanstack/react-query @tesseraui/react
```

For the Inertia mode also install `@inertiajs/react` and `inertiajs/inertia-laravel`. Then import the styles once, Tessera first:

```ts
import "@tesseraui/react/styles.css";
import "@mosaickit/react/styles.css";
```

Continue with the [quick start](../quick-start/).
