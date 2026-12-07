---
title: Authorization
description: Policies on every endpoint, per-record abilities and field visibility.
sidebar:
  order: 6
---

Mosaic uses Laravel Policies. Every endpoint calls one, and a model without a Policy is denied unless `mosaic.authorization.require_policy` is `false`. A Policy without the needed method also denies.

| Endpoint | Policy method |
| --- | --- |
| List, CSV export, metrics | `viewAny` (export uses `export` when it exists) |
| Show | `view` |
| Create | `create` |
| Update | `update` |
| Delete | `delete` |
| Restore / force delete | `restore` / `forceDelete` |
| Nested relation | `view` on the parent and `viewAny` on the related resource |
| Attach / detach | `attach{Relation}` / `detach{Relation}`, otherwise `update` |
| Action | `canRun` of the action, otherwise `update`, per record |

The order is fixed: a record outside the query scope is a 404 first, then the Policy (403), and only then are the query parameters validated (400), so an unauthorized user learns nothing about the schema.

## Abilities in responses

Add `abilities=1` to any read or write request to get the user's permissions per record:

```json
{ "id": 1, "title": "Hello", "_abilities": { "view": true, "update": true, "delete": false, "restore": false, "force_delete": false } }
```

The panel uses this to show or hide buttons. The schema endpoint also returns resource-level abilities: `view_any`, `create` and `export`.

## Fields

`canSee()` hides a field from one user everywhere, and `readonly()` keeps it visible but not writable. See [Fields](../fields/#visibility-and-access).
