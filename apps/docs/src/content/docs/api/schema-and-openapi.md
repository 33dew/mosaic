---
title: Schema and OpenAPI
description: The schema endpoint, the OpenAPI 3.1 document and the artisan commands that export them.
sidebar:
  order: 4
---

## Schema

`GET /api/mosaic/schema` describes the resources the current user can see: fields with types, rules, filters and visibility, sorts, actions, metrics and abilities. The panel renders itself from it.

```sh
php artisan mosaic:schema --output=schema.json
```

The command exports the full definition without a user context (`abilities: null`), which is what the type generator needs.

## OpenAPI 3.1

```sh
php artisan mosaic:openapi --output=openapi.json --server=https://api.example.com
```

The document is built from the same definitions as the schema. It has one schema per resource (`Post`, `PostCreate`, `PostUpdate`), the exact body of every action and relation operation (`operationId` such as `syncPostTags` or `runOrderCancelOrder`), `deepObject` parameters for `filter`, `page` and `fields`, and both `bearerAuth` (Sanctum tokens) and `sessionCookie` security schemes.

It is also served at `GET /api/mosaic/openapi.json` behind the API middleware. Set `mosaic.openapi.enabled` to `false` to turn the endpoint off and generate the file in CI instead: the document describes every field, including fields hidden from some users by `canSee`.

## Keeping the contract honest

The Mosaic repository runs a contract test on its demo app: it exports the schema and OpenAPI document, validates the document, generates TypeScript types, records real API responses and checks each of them against both the OpenAPI schema and the generated types. See the [contract test recipe](../../recipes/contract-test/) to do the same in your app.
