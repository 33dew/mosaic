---
title: Fields
description: Field types, validation, visibility, filters, sorting and search.
sidebar:
  order: 2
---

Fields describe what the API reads, writes, filters, sorts and searches. Nothing else on the model is exposed or writable: the model's `$fillable` has no effect on the API.

```php
Text::make('sku', 'SKU')->required()->max(32)->unique()->searchable()->sortable()->filterable(),
```

The first argument is the model attribute, the optional second one the label (by default derived from the attribute: `published_at` → `Published at`).

## Types

| Field | JSON value | Filter operators |
| --- | --- | --- |
| `Id` | integer or string key | `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `nin` |
| `Text`, `Email`, `Textarea`, `Markdown` | string | `eq`, `neq`, `in`, `nin`, `null`, `like` |
| `Password` | never returned | none |
| `Number` (`->integer()` for whole numbers) | number | `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `nin`, `null` |
| `Money::make('price')->currency('EUR')` | integer in minor units (cents) | `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `in`, `nin`, `null` |
| `Boolean` | boolean | `eq`, `null` |
| `Enum::make('status', Status::class)` | backing value | `eq`, `neq`, `in`, `nin`, `null` |
| `Date` | `Y-m-d` | `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `null` |
| `DateTime` | ISO 8601 in UTC with `Z` | `eq`, `neq`, `gt`, `gte`, `lt`, `lte`, `null` |
| `File`, `Image` | `{ path, url }` | `null` |
| `BelongsTo`, `MorphTo`, `HasMany`, `BelongsToMany`, `MorphMany` | see [Relationships](../relationships/) | |

`Money` stores and returns whole minor units, so `1999` is €19.99 and there are no rounding errors. `->decimals(0)` fits currencies without minor units such as JPY. The schema carries `currency` and `decimals`, the panel shows and edits amounts in the user's locale (`€19.99`, `19,99 €`), CSV exports write major units (`19.99`), and `min()`, `max()` and filters work in minor units. See [Money](../../recipes/money/).

Enum labels come from a `label()` method on the enum case, otherwise from the case name (`InStock` → `In Stock`), and go through the translator.

## Validation

| Method | Effect |
| --- | --- |
| `required()` | Required on create; on update (PATCH) the field may be omitted but not emptied |
| `nullable()` | Accepts `null` |
| `unique()` | Unique in the model table, ignoring the current record on update |
| `min($value)` / `max($value)` | Length for strings, value for numbers, kilobytes for files |
| `rules(...$rules)` | Any Laravel rules for both create and update |
| `creationRules(...$rules)` / `updateRules(...$rules)` | Rules for one of them |
| `default($value)` | Value used on create when the field is missing |

Errors are standard Laravel 422 responses keyed by attribute. A custom label (`Text::make('sku', 'SKU')`) is used in the messages.

## Visibility and access

| Method | Effect |
| --- | --- |
| `hideFromIndex()` / `hideFromDetail()` | Not returned in lists / single records |
| `hideWhenCreating()` / `hideWhenUpdating()` | Not writable on create / update |
| `onlyOnForms()` / `exceptOnForms()` | Shortcuts for the above |
| `readonly(bool\|Closure)` | Returned but never written |
| `canSee(fn (Request $request): bool)` | Hidden from this user everywhere: responses, schema, filters, sorts, search, `fields` and writes |

## Querying

| Method | Effect |
| --- | --- |
| `sortable()` | Allowed in `sort` |
| `filterable()` | Allowed in `filter`, with the operators of its type |
| `searchable()` | Matched by `search` (on `BelongsTo`, the searchable fields of the related resource) |

## Files and images

```php
Image::make('cover_path', 'Cover')->directory('covers')->maxSize(1024)->nullable(),
File::make('contract_path')->disk('local')->acceptedTypes('pdf')->temporaryUrl(10),
```

| Method | Effect |
| --- | --- |
| `disk($name)` | Storage disk, default `mosaic.files.disk` |
| `directory($path)` | Directory on the disk |
| `acceptedTypes(...$extensions)` | Allowed extensions, checked by extension and MIME type |
| `maxSize($kilobytes)` | Largest upload |
| `temporaryUrl($minutes = 5)` | Signed URLs for private disks |

Files are written only from uploads (`multipart/form-data`; for PATCH send `_method=PATCH`) or cleared with `null`. A path sent as text is rejected. The old file is deleted after a successful save, the new one after a failed save, and both disappear when the record is force deleted.
