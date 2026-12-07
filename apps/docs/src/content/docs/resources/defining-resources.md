---
title: Defining resources
description: The Resource class, its static options and the query scope.
sidebar:
  order: 1
---

A resource maps one Eloquent model to the API. It is a class extending `Mosaic\Resource`:

```php
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Mosaic\Resource;

class OrderResource extends Resource
{
    public static string $model = Order::class;

    public static string $title = 'number';

    public static ?string $defaultSort = '-placed_at';

    public static ?int $perPage = 50;

    public function fields(): array
    {
        return [/* … */];
    }

    public function query(Builder $query, Request $request): Builder
    {
        return $query->where('archived', false);
    }
}
```

## Static options

| Property | Default | Meaning |
| --- | --- | --- |
| `$model` | required | Eloquent model class |
| `$title` | `'id'` | Attribute used as the record title in the panel, search results and CSV exports of related records |
| `$defaultSort` | `null` | Sort used when the request has none, e.g. `'-created_at'` |
| `$perPage` | `null` | Default page size of this resource; falls back to `mosaic.pagination.default_size` |
| `$globallySearchable` | `true` | Include the resource in the [global search](../../api/querying/#global-search) |
| `$tenantScoped` | `true` | Scope the resource to the current tenant when [multi-tenancy](../../advanced/multi-tenancy/) is on |

## Names and labels

| Method | Default | Example for `OrderItemResource` |
| --- | --- | --- |
| `uriKey()` | plural kebab case of the class name without `Resource` | `order-items` |
| `label()` | title case of the URI key | `Order Items` |
| `singularLabel()` | singular of the label | `Order Item` |

All three are static and can be overridden. Labels go through Laravel's translator, so `lang/pl.json` can translate them without touching the class. The `uriKey` `mosaic` is reserved.

## Query scope

`query()` narrows every query of the resource: lists, single records, writes, actions, exports, metrics, search, nested relations, `include` and the validation of foreign keys pointing at this resource. A record outside the scope is a 404.

```php
public function query(Builder $query, Request $request): Builder
{
    return $request->user()->is_admin ? $query : $query->whereBelongsTo($request->user(), 'author');
}
```

## Soft deletes

When the model uses `SoftDeletes`, the resource gets `filter[trashed]=with|only|without`, the `restore` and `force` routes and the matching panel buttons. Nothing has to be configured.

## Generating a resource

```sh
php artisan make:mosaic-resource PostResource --model=Post
```

Publish the stub with `php artisan vendor:publish --tag=mosaic-stubs` to change the generated class.
