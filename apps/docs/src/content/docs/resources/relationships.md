---
title: Relationships
description: BelongsTo, MorphTo and to-many relations, nested endpoints, attach, detach and sync.
sidebar:
  order: 3
---

Relation fields point at another resource, so the related records go through that resource's fields, scope and Policy.

## BelongsTo

```php
BelongsTo::make('author', UserResource::class)->required()->filterable()->searchable(),
```

- Read: the foreign key under the relation name (`"author": 12`), or the full record with `include=author`.
- Write: the key under the relation name (`{ "author": 12 }`). The key is validated with the related resource's query, including its scope and tenant, not with a bare `exists` rule.
- Filter: `filter[author]=12`, `filter[author]=12,15`.
- Search: `searchable()` matches the searchable fields of the related resource.

## MorphTo

```php
MorphTo::make('commentable')->types([PostResource::class, VideoResource::class]),
```

Read and written as `{ "type": "posts", "id": 1 }`. Only the listed resources are accepted and the record must exist in their query.

## HasMany, BelongsToMany and MorphMany

```php
HasMany::make('comments', CommentResource::class)->filterable(),
BelongsToMany::make('tags', TagResource::class)->pivotFields([
    Number::make('position')->integer()->nullable(),
]),
MorphMany::make('reactions', ReactionResource::class),
```

To-many relations are not part of the record payload. They have their own endpoint with the related resource's filters, sorts, search, includes and pagination:

```http
GET /api/posts/1/tags?sort=name&page[size]=10
```

Records of a `BelongsToMany` relation carry a `pivot` object with the pivot fields. With `filterable()` the parent can be filtered by related keys: `filter[tags]=3,4` (`eq`, `in`, `nin`, `null`).

## Attach, detach and sync

Only `BelongsToMany` relations can be changed:

```http
POST   /api/posts/1/tags   { "ids": [3, 4], "pivot": { "position": 1 } }
DELETE /api/posts/1/tags   { "ids": [3] }
PUT    /api/posts/1/tags   { "ids": [4, 5] }
```

The response is `{ "data": { "attached": [...], "detached": [...], "updated": [...] } }`. Ids are validated with the related resource's query and limited by `mosaic.relations.max_ids`. Sync never detaches records the user cannot see.

Authorization uses `attachTags` / `detachTags` on the parent's Policy (sync needs both) and falls back to `update` when those methods do not exist.

The relation names `actions`, `restore` and `force` are reserved because they collide with routes.
