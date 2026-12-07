---
title: Introduction
description: What Mosaic is, what it generates and how the packages fit together.
sidebar:
  order: 1
---

Mosaic is a declarative backend and admin panel for Laravel. You describe a model once, as a PHP `Resource` with fields, filters, actions and metrics, and Mosaic derives everything else from that definition:

- a REST API with CRUD, pagination, filters, sorting, search, includes, sparse fieldsets, actions, metrics and CSV export,
- validation rules for create and update,
- authorization through Laravel Policies on every endpoint, record and field,
- a schema endpoint, an OpenAPI 3.1 document and generated TypeScript types,
- a typed API client with TanStack Query hooks,
- an optional React admin panel built on [Tessera](https://github.com/33dew/tessera).

## Packages

| Package | Where | What it does |
| --- | --- | --- |
| `mosaickit/laravel` | Composer | Resources, fields, endpoints, schema, OpenAPI, artisan commands |
| `@mosaickit/client` | npm | Typed API client, type generator (`mosaic generate`) and TanStack Query hooks |
| `@mosaickit/react` | npm | Admin panel rendered from the schema, sign-in screens, themes and translations |

The Laravel package works on its own. The panel is an ordinary client of the public API: there are no private endpoints, so anything the panel can do, a mobile app or your own frontend can do too.

## How a request flows

```
HTTP  →  middleware from the config (api, auth:sanctum)
      →  resource resolved from the URL (404 for unknown resources)
      →  Policy: viewAny / view / create / update / delete / restore / forceDelete
      →  query parser: filter, sort, search, include, fields, page
           every parameter checked against the resource definition (400 when not allowed)
      →  query builder: scopes, eager loading from include, page size limit
      →  writes: validation from field rules, only declared fields are filled
      →  serialization: fields visible to the user in this context
      →  JSON response: data / meta / links, or a standard Laravel 422
```

## Compared to other tools

| | Mosaic | Filament | Laravel Nova | Orion | spatie/laravel-query-builder |
| --- | --- | --- | --- | --- | --- |
| Model described once | yes | yes (panel) | yes (panel) | partly | no |
| REST API for your own frontend | yes | no | no | yes | query layer only |
| OpenAPI | 3.1 from the definition | no | no | yes | no |
| TypeScript types and client | yes, with TanStack Query hooks | no | no | no | no |
| Panel | React (Tessera), Inertia or SPA | Livewire | Vue (Inertia) | no | no |
| License | MIT | MIT | paid | MIT | MIT |

## Requirements

- PHP 8.5 and Laravel 13
- Node 20.19 or newer for the npm packages (the monorepo itself uses Node 24)
- React 19 and TanStack Query 5 for the panel and the hooks
