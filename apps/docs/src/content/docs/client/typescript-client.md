---
title: TypeScript client
description: Generate types from the schema and call the API with a typed client.
sidebar:
  order: 1
---

## Generate types

```sh
php artisan mosaic:schema --output=schema.json
npx mosaic generate --input schema.json --output src/mosaic.ts
```

`--input` also accepts the URL of the schema endpoint (`--token` adds a bearer token). The file exports one interface per resource (`Post`, `PostCreate`, `PostUpdate`), `MosaicResources` and `mosaicResourceKeys`.

## Create a client

```ts
import { createClient } from "@mosaickit/client";
import type { MosaicResources } from "./mosaic";

export const client = createClient<MosaicResources>({
  baseUrl: "https://shop.test/api",
  headers: () => ({ Authorization: `Bearer ${token()}` }),
});
```

| Option | Meaning |
| --- | --- |
| `baseUrl` | URL with the Mosaic prefix |
| `headers` | Object or function called for every request |
| `credentials` | `fetch` credentials, e.g. `"same-origin"` for Sanctum SPA sessions |
| `locale` | String or function sent as `Accept-Language` |
| `fetch` | Custom `fetch` implementation |

## Resources

```ts
const posts = client.resource("posts");

const page = await posts.list({
  filter: { status: ["draft", "review"], published_at: { gte: "2026-01-01" } },
  sort: ["-published_at", "title"],
  search: "laravel",
  include: ["author"],
  page: { number: 1, size: 25 },
});

page.data[0]?.author.name;

const post = await posts.create({ title: "Hello", status: "draft", author: 12 });
await posts.update(post.id, { status: "published" });
await posts.delete(post.id);
```

Filters, sorts and includes are typed from the schema, and `include` changes the type of the related field from a key to a record.

| Method | Endpoint |
| --- | --- |
| `list(params)` / `cursor(params)` | page or cursor pagination |
| `get(id, params)` | single record |
| `create(data)` / `update(id, data)` | write; a `Blob` in the data switches to `FormData` |
| `delete(id)` / `restore(id)` / `forceDelete(id)` | delete and soft delete routes |
| `exportUrl(params)` | URL of the CSV export |
| `relation(name)` | `list`, `attach`, `detach`, `sync` of a to-many relation |
| `action(key)` | `run({ ids, fields })` and `runOn(id, { fields })` |
| `metric(key, { range })` | metric result typed by its kind |

`client.search(term)` calls the global search and `client.schema()` the schema endpoint.

## Errors

| Class | When |
| --- | --- |
| `MosaicValidationError<Input>` | 422, with `errors` typed by the input fields |
| `MosaicQueryError` | 400, a query parameter was not allowed |
| `MosaicError` | any other status, with `status` and `body` |

```ts
try {
  await posts.create(input);
} catch (error) {
  if (isValidationError(error)) {
    error.errors.title;
  }
}
```
