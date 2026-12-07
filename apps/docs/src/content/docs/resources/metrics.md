---
title: Metrics
description: Values, trends and partitions declared in PHP and shown on the dashboard.
sidebar:
  order: 5
---

Metrics are declared in `metrics()` of a resource and computed on the resource's query, so its scope and tenant apply.

```php
use Mosaic\Metrics\Partition;
use Mosaic\Metrics\Trend;
use Mosaic\Metrics\Value;

public function metrics(): array
{
    return [
        Value::make('revenue')->sum('total')->divideBy(100)->dateColumn('placed_at')->format('currency:EUR')->onDashboard(),
        Value::make('orders')->count()->dateColumn('placed_at')->onDashboard(),
        Trend::make('orders-per-day', 'Orders per day')->count()->dateColumn('placed_at')->ranges([30, 90]),
        Partition::make('orders-by-status', 'Orders by status')->count()->groupBy('status'),
    ];
}
```

## Types

| Type | Result |
| --- | --- |
| `Value` | One aggregate and the value of the previous period of the same length |
| `Trend` | A daily series with missing days filled with zeros, plus the total |
| `Partition` | The aggregate per value of `groupBy()` column, labeled from the `Enum` field or `labels()` |

## Options

| Method | Meaning |
| --- | --- |
| `count()`, `sum($column)`, `average($column)`, `min($column)`, `max($column)` | Aggregate |
| `dateColumn($column)` | Column used for ranges |
| `ranges([7, 30, 365])` | Allowed ranges in days; the first is the default |
| `query(fn (Builder $query): Builder)` | Narrows the query of this metric |
| `divideBy($divisor)` | Converts units, e.g. cents to euros |
| `format('number' \| 'integer' \| 'percent' \| 'currency:EUR')` | Display hint for clients; `percent` expects a fraction |
| `prefix($text)` / `suffix($text)` | Text around the value |
| `onDashboard()` | Shown on the panel's home page |
| `canSee(fn (Request $request): bool)` | Hidden from other users |
| `Partition::labels([...] \| Closure)` / `limit($n)` | Group labels and the number of groups |

## Endpoint

```http
GET /api/orders/metrics/revenue?range=30
```

```json
{ "data": { "type": "value", "range": 30, "value": 341908.53, "previous": 298200.1 } }
```

It needs `viewAny` on the resource and passes `canSee`. A range outside `ranges()` is a 400.
