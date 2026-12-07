# Mosaic

**Declarative REST API, typed contract and admin panel for Laravel, from a single resource definition.**

[![Packagist](https://img.shields.io/packagist/v/mosaickit/laravel)](https://packagist.org/packages/mosaickit/laravel)
[![npm](https://img.shields.io/npm/v/@mosaickit/react)](https://www.npmjs.com/package/@mosaickit/react)
[![CI](https://github.com/33dew/mosaic/actions/workflows/ci.yml/badge.svg)](https://github.com/33dew/mosaic/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

```sh
composer require mosaickit/laravel
npm install @mosaickit/client @mosaickit/react
```

Describe a model once, as a PHP `Resource` with fields, filters and actions. Mosaic turns it into a REST API with validation, authorization and pagination, a schema endpoint with OpenAPI 3.1 and generated TypeScript types, and an optional React admin panel built on [Tessera](https://github.com/33dew/tessera).

```php
class PostResource extends Resource
{
    public static string $model = Post::class;

    public function fields(): array
    {
        return [
            Id::make(),
            Text::make('title')->required()->max(200)->searchable()->sortable(),
            Markdown::make('body')->hideFromIndex(),
            Enum::make('status', PostStatus::class)->filterable(),
            BelongsTo::make('author', UserResource::class)->filterable()->searchable(),
            BelongsToMany::make('tags', TagResource::class),
            DateTime::make('published_at')->sortable()->filterable(),
        ];
    }

    public function actions(): array
    {
        return [PublishPosts::make()->bulk()];
    }
}
```

```http
GET /api/posts?filter[status]=draft&sort=-published_at&search=laravel&include=author&page[size]=25
```

## Highlights

- **One definition, every layer.** Routes, validation rules, policies, API responses, OpenAPI, TypeScript types and panel screens all come from the same `Resource`.
- **Headless or with a panel.** Use only the API, embed the panel in your Laravel app through Inertia, or run it as a separate SPA authenticated with Sanctum.
- **Safe by default.** Mass assignment only through declared fields, whitelisted filters, sorts and includes, page size limits and Laravel Policies on every endpoint and field.
- **Typed end to end.** A generated client with TanStack Query hooks keeps the frontend in sync with the backend.

## Packages

| Package | Description |
| --- | --- |
| [`mosaickit/laravel`](packages/laravel) | Composer package: resources, fields, endpoints, OpenAPI, artisan commands |
| [`@mosaickit/client`](packages/client) | Typed API client and TanStack Query hooks generated from the schema |
| [`@mosaickit/react`](packages/react) | Admin panel rendered from the schema with Tessera components |

## Documentation

Guides and reference live in [`apps/docs`](apps/docs) and are published at https://33dew.github.io/mosaic. Run them locally with `pnpm docs`.

## Starter kit

[`33dew/mosaic-starter`](https://github.com/33dew/mosaic-starter) is a minimal Laravel 13 application with Mosaic, Fortify sign-in and the panel at `/admin`, ready to use as a template for a new project. Its source lives in [`apps/starter`](apps/starter) and is synced on every release. [`apps/demo`](apps/demo) is a larger shop example with relationships, actions, metrics and both panel modes.

## Development

Requirements: PHP 8.5, Composer 2, Node 24 and pnpm 12.

```sh
pnpm install
composer --working-dir=packages/laravel install
composer --working-dir=apps/demo install
composer --working-dir=apps/starter install
cp apps/demo/.env.example apps/demo/.env && php apps/demo/artisan key:generate
cp apps/starter/.env.example apps/starter/.env && php apps/starter/artisan key:generate
touch apps/demo/database/database.sqlite && pnpm demo:fresh
pnpm dev
pnpm check
pnpm e2e
```

`pnpm dev` serves the demo on http://localhost:8000. Sign in as `admin@example.com` / `password` and open the panel at `/admin` (Inertia) or `/spa` (single page app with the browser router). Both render the same `@mosaickit/react` components from the schema and talk to the same REST API.

## License

[MIT](LICENSE)
