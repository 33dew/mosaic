---
title: Endpoints and responses
description: Routes generated for every resource, the response format and error codes.
sidebar:
  order: 1
---

A resource with the URI key `posts` gets these routes under the prefix from the config (`api` by default):

| Method | Path | Purpose | Policy |
| --- | --- | --- | --- |
| GET | `/api/posts` | list | `viewAny` |
| POST | `/api/posts` | create | `create` |
| GET | `/api/posts/{id}` | show | `view` |
| PATCH | `/api/posts/{id}` | partial update | `update` |
| DELETE | `/api/posts/{id}` | delete | `delete` |
| POST | `/api/posts/{id}/restore` | restore (soft deletes) | `restore` |
| DELETE | `/api/posts/{id}/force` | force delete (soft deletes) | `forceDelete` |
| GET | `/api/posts/{id}/{relation}` | nested to-many relation | `view` + `viewAny` of the related resource |
| POST / DELETE / PUT | `/api/posts/{id}/{relation}` | attach / detach / sync | `attach{Relation}` / `detach{Relation}`, else `update` |
| POST | `/api/posts/actions/{action}` | bulk action | `canRun` or `update` per record |
| POST | `/api/posts/{id}/actions/{action}` | action on one record | `canRun` or `update` |
| GET | `/api/posts/export.csv` | CSV export with the list's filters | `export`, else `viewAny` |
| GET | `/api/posts/metrics/{metric}` | metric result | `viewAny` + `canSee` |
| GET | `/api/mosaic/search` | global search | `viewAny` per resource |
| GET | `/api/mosaic/schema` | schema for the current user | per resource |
| GET | `/api/mosaic/openapi.json` | OpenAPI 3.1 document | authenticated |
| GET | `/api/mosaic/health` | health check | public |

Route names follow `mosaic.{uriKey}.{index|store|show|update|destroy|…}`.

## Responses

Lists have `data`, `meta` and `links`:

```json
{
  "data": [{ "id": 1, "title": "Hello", "status": "draft", "author": 12 }],
  "meta": { "current_page": 1, "per_page": 25, "total": 134, "last_page": 6, "from": 1, "to": 25 },
  "links": { "first": "…", "prev": null, "next": "…", "last": "…" }
}
```

A cursor page has `per_page`, `next_cursor` and `prev_cursor` in `meta` and no total. A single record is `{ "data": {…} }`, a create returns 201 and a delete 204.

JSON keys are the model attributes, `id` is always present, `Date` fields are `Y-m-d` and `DateTime` fields ISO 8601 in UTC.

## Errors

| Status | When | Body |
| --- | --- | --- |
| 400 | filter, sort, include, field, page or search not allowed | `{ "message": "…", "errors": { "sort": ["Sorting by [body] is not allowed. Allowed: id, title."] } }` |
| 401 | not authenticated | Laravel default |
| 403 | denied by a Policy | Laravel default |
| 404 | unknown resource, or record outside the scope | Laravel default |
| 422 | validation | Laravel default: `message` and `errors` per field |
| 429 | rate limited | Laravel default |

Unknown parameters are never silently ignored: the 400 response lists the allowed values. Keys of 400 errors are `sort`, `filter.{field}`, `include`, `fields.{resource}`, `search`, `page.size`, `page.number` and `page.cursor`.
