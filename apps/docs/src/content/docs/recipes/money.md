---
title: Money
description: Store amounts in minor units and show them as currency in the panel and metrics.
sidebar:
  order: 4
---

Store amounts as integers in the smallest unit of the currency (cents) to avoid rounding errors, and declare them with `Money`:

```php
Money::make('price')->currency('EUR')->required()->min(0)->sortable()->filterable(),
Money::make('total')->currency('EUR')->readonly()->sortable(),
Money::make('amount')->currency('JPY')->decimals(0),
```

| Where | Value of €19.99 |
| --- | --- |
| Database column and JSON | `1999` |
| `min()`, `max()`, `filter[price][gte]` | minor units: `min(100)` is €1.00 |
| Schema | `type: "money"`, `meta: { currency: "EUR", decimals: 2 }` |
| OpenAPI | `integer` with a description of the currency |
| TypeScript | `number` |
| CSV export | `19.99` |
| Panel | `€19.99` or `19,99 €` in the user's locale |

The panel edits amounts in major units and sends minor units back, and its range filters convert the same way, so users never type cents.

Metrics convert and format the same columns:

```php
Value::make('revenue')->sum('total')->divideBy(100)->format('currency:EUR')->dateColumn('placed_at'),
Value::make('average-order')->average('total')->divideBy(100)->format('currency:EUR'),
```

`divideBy()` scales the value and the previous period, and `currency:EUR` makes the panel format it with `Intl.NumberFormat` in the user's locale (`€1,026.29`, `1 026,29 €`).
