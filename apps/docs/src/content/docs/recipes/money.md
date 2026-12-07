---
title: Money in cents
description: Store amounts as integers and show them as currency in metrics.
sidebar:
  order: 4
---

Store amounts as integers in the smallest unit to avoid rounding errors:

```php
Number::make('total')->integer()->min(0)->sortable()->filterable(),
```

Metrics convert and format them:

```php
Value::make('revenue')->sum('total')->divideBy(100)->format('currency:EUR')->dateColumn('placed_at'),
Value::make('average-order')->average('total')->divideBy(100)->format('currency:EUR'),
```

`divideBy()` scales the value and the previous period, and `currency:EUR` makes the panel format it with `Intl.NumberFormat` in the user's locale (`€1,026.29`, `1 026,29 €`).
