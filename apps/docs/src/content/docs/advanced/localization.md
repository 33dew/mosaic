---
title: Localization
description: Translate API messages, schema labels and the panel; English and Polish ship with Mosaic.
sidebar:
  order: 1
---

Mosaic ships English and Polish for the API messages and the panel.

## API messages

Errors of the query parser, actions and relations use `mosaic::messages.*` translations. Publish them to change wording or add a language:

```sh
php artisan vendor:publish --tag=mosaic-lang
```

Validation errors are Laravel's own and follow your app's `lang` files.

## Schema labels

Resource labels, field labels, enum option labels, action names and confirmations, metric names and partition labels all go through Laravel's translator. Translate them in `lang/{locale}.json` without touching the resources:

```json
{
  "Products": "Produkty",
  "Product": "Produkt",
  "Unit price": "Cena jednostkowa",
  "Orders by status": "Zamówienia według statusu"
}
```

## Language per request

By default the API uses the app locale. To let clients choose, list the supported languages:

```php
// config/mosaic.php
'locales' => ['en', 'pl'],
```

Mosaic routes then pick the best match from `Accept-Language` (`pl-PL` matches `pl`). Unsupported languages keep the app locale. The TypeScript client sends the header with the `locale` option:

```ts
createClient({ baseUrl: "/api", locale: () => document.documentElement.lang });
```

## Panel

```tsx
<MosaicPanel client={client} router={router} locale="pl-PL" />
<LoginPage fortify={fortify} locale="pl-PL" />
```

The label set is picked by language (`en` or `pl`, English for anything else), and `locale` is also used to format numbers, dates and metrics. Tessera components (data grid, command palette, date pickers, combobox, stats) get their texts from the same set. Override single texts with `labels`:

```tsx
<MosaicPanel locale="pl" labels={{ home: "Start", create: (name) => `Nowy: ${name}` }} />
```

For another language, copy `defaultLabels` (or `plLabels`), translate it and pass it as `labels`. The sign-in screens take their own `labels`, starting from `defaultAuthLabels`.
