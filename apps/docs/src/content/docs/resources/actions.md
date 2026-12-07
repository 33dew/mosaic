---
title: Actions
description: Custom operations on one or many records, with fields, confirmation and authorization.
sidebar:
  order: 4
---

An action is a class with a `handle` method. It receives the validated fields and the records:

```php
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Fluent;
use Mosaic\Actions\Action;
use Mosaic\Actions\ActionResponse;
use Mosaic\Fields\Textarea;

/**
 * @extends Action<Order>
 */
class CancelOrder extends Action
{
    public function fields(): array
    {
        return [Textarea::make('reason')->required()->max(500)];
    }

    /**
     * @param  Fluent<string, mixed>  $fields
     * @param  Collection<int, Order>  $models
     */
    public function handle(Fluent $fields, Collection $models): ActionResponse
    {
        $models->each->cancel($fields->string('reason')->toString());

        return ActionResponse::danger('The order has been cancelled.');
    }
}
```

Register it on the resource:

```php
public function actions(): array
{
    return [
        CancelOrder::make()
            ->confirm('Cancel this order? The customer will not be charged.')
            ->canRun(fn (Request $request, Order $order): bool => $order->isCancellable()),
        MarkOrdersShipped::make()->bulk(),
    ];
}
```

`handle` is called through the container, so extra parameters are injected.

## Modes

| Method | Endpoint |
| --- | --- |
| default | `POST /api/orders/{id}/actions/cancel-order` with `{ "fields": {…} }` |
| `bulk()` | also `POST /api/orders/actions/cancel-order` with `{ "ids": [...], "fields": {…} }` |
| `onlyBulk()` | only the bulk endpoint |

The URI key is the kebab case class name and the name the class name in words; override `uriKey()` and `name()` to change them. Bulk actions accept up to `mosaic.actions.max_records` ids.

## Authorization

- `canSee(fn (Request $request): bool)` hides the action; a hidden action is a 404.
- `canRun(fn (Request $request, Model $model): bool)` decides per record. Without it the Policy's `update` method decides.
- If any record is not allowed the whole request is a 403 and nothing runs.

## Fields and validation

Action fields are ordinary Mosaic fields validated like on create. Errors are 422 responses with keys prefixed by `fields.` (`fields.reason`).

## Responses

| Response | Panel behavior |
| --- | --- |
| `ActionResponse::message($text)` | success toast |
| `ActionResponse::danger($text)` | error toast |
| `ActionResponse::redirect($url)` | navigates to the URL |
| `ActionResponse::download($url, $filename)` | downloads the file |
| `null` | default success message |

The API returns `{ "data": { "type": "message", "message": "…" } }`.
