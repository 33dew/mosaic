---
title: Creating and updating
description: Request bodies, validation, partial updates and file uploads.
sidebar:
  order: 3
---

## Create

```http
POST /api/posts
Content-Type: application/json

{ "title": "Hello", "status": "draft", "author": 12, "tags": [1, 2] }
```

Only declared, visible and writable fields are read. Unknown keys and attributes outside the definition (`id`, `created_at`, a raw `author_id`) are ignored. The response is 201 with the record.

## Update

`PATCH` is partial: every field is optional, and required fields cannot be emptied.

```http
PATCH /api/posts/1

{ "status": "published" }
```

## Validation

Rules come from the fields (`required`, `nullable`, `unique`, `min`, `max`, type rules and custom rules). Errors are Laravel's standard 422:

```json
{ "message": "The title field is required.", "errors": { "title": ["The title field is required."] } }
```

## Files

Send `multipart/form-data`. For updates use `POST` with `_method=PATCH`, because PHP does not parse multipart bodies of PATCH requests. The TypeScript client does both automatically when a value is a `Blob`.

```sh
curl -X POST /api/posts/1 -F _method=PATCH -F cover_path=@cover.jpg
```

## Transactions

Each write runs in a database transaction together with its relations and file handling, so a failed save leaves no partial state.
