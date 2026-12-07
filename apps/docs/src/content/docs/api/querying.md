---
title: Querying lists
description: Filters, sorting, search, includes, sparse fieldsets, pagination and the global search.
sidebar:
  order: 2
---

```
GET /api/posts
  ?filter[status]=draft                 equals
  &filter[status]=draft,review          in
  &filter[published_at][gte]=2026-01-01 operator
  &filter[author]=12                    BelongsTo by key
  &search=laravel                       searchable fields, also through BelongsTo
  &sort=-published_at,title             minus = descending
  &include=author                       BelongsTo relations as records
  &fields[posts]=id,title,status        sparse fieldsets
  &abilities=1                          _abilities on every record
  &page[number]=2&page[size]=25         page pagination
```

## Filters

Only fields marked `filterable()` can be filtered, each with the operators of its type (see [Fields](../../resources/fields/#types)):

| Operator | Example | Meaning |
| --- | --- | --- |
| `eq` | `filter[status]=draft` or `filter[status][eq]=draft` | equals |
| `neq` | `filter[status][neq]=draft` | not equal |
| `gt`, `gte`, `lt`, `lte` | `filter[views][gte]=100` | comparisons |
| `in`, `nin` | `filter[status][in]=draft,review` | in / not in a list |
| `null` | `filter[published_at][null]=true` | is (not) null |
| `like` | `filter[title][like]=laravel` | contains, `%` and `_` matched literally |

Values are validated per type (dates, numbers, enum values, booleans). Soft-deleting resources also accept `filter[trashed]=with|only|without`.

## Sorting

`sort` takes a comma-separated list of `sortable()` fields, `-` for descending. The primary key is always added as a tie-breaker so pages are stable. Without `sort` the resource's `$defaultSort` applies.

## Search

`search` matches every `searchable()` field with `LIKE` (`ILIKE` on PostgreSQL), and the searchable fields of related resources through `BelongsTo`. The term is limited by `mosaic.search.max_length`.

## Includes and fields

`include` loads `BelongsTo` relations as records instead of keys, eager loaded without N+1 queries, and checks `viewAny` of the related resource. `fields[resource]` limits the returned fields of the resource or of an included resource.

## Pagination

Page pagination is the default: `page[number]` and `page[size]` (up to `mosaic.pagination.max_size`). The presence of `page[cursor]`, even empty, switches to cursor pagination, which is faster on large tables. Cursor pagination cannot sort by a nullable field.

## CSV export

`GET /api/posts/export.csv` accepts the same filters, sort, search, `fields` and `include` as the list, without pagination. Rows are streamed, limited by `mosaic.export.max_records`, and protected against CSV injection.

## Global search

```http
GET /api/mosaic/search?search=ada
```

```json
{ "data": [{ "resource": "customers", "id": 7, "title": "Ada Lovelace" }] }
```

It searches every resource with `$globallySearchable = true` that has searchable fields and that the user may `viewAny`, returning up to `mosaic.search.global_limit` results per resource.
