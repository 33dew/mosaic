# Mosaic starter kit

A Laravel 13 application with [Mosaic](https://33dew.github.io/mosaic) already wired in: a REST API generated from resources, an OpenAPI 3.1 document and the admin panel at `/admin`, with Fortify sign-in, two-factor authentication and English and Polish translations.

## Getting started

Requirements: PHP 8.5, Composer 2 and Node 24.

```sh
git clone https://github.com/33dew/mosaic-starter.git my-app
cd my-app
composer install
npm install
cp .env.example .env
php artisan key:generate
touch database/database.sqlite
php artisan migrate --seed
npm run build
php artisan serve
```

Open http://localhost:8000/admin and sign in as `admin@example.com` / `password`. Change the password or the seeder before deploying.

During development run `npm run dev` next to `php artisan serve` for hot reload.

## What is inside

| Path | Purpose |
| --- | --- |
| `app/Mosaic/UserResource.php` | the first resource; every class in `app/Mosaic` is discovered automatically |
| `app/Policies/UserPolicy.php` | authorization for the resource (users cannot delete themselves) |
| `resources/js/admin.tsx`, `resources/js/pages/panel.tsx` | Inertia entry point and the panel page with `MosaicPanel` |
| `resources/js/client.ts` | API client, Fortify client and theme |
| `resources/js/pages/auth` | sign-in, two-factor and password reset screens |
| `routes/web.php` | `/admin/{path?}` behind `auth` and the language switch |
| `tests`, `e2e` | Pest feature tests and Playwright end-to-end tests |

Add a resource with `php artisan make:mosaic-resource PostResource`, then describe its fields. The API, validation, OpenAPI and panel screens follow from that class. See the [documentation](https://33dew.github.io/mosaic) for fields, relationships, actions, metrics and theming.

## Checks

```sh
composer check
npm run typecheck
npm run e2e
```

`composer check` runs Pint, Larastan at level max and Pest. `npm run e2e` builds the assets and runs Playwright against a fresh SQLite database (install the browser once with `npx playwright install chromium`).

## License

MIT
