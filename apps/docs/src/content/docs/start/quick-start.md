---
title: Quick start
description: From a model to a working API, OpenAPI document and panel in a few minutes.
sidebar:
  order: 3
---

This walkthrough assumes a `Post` model with `title`, `body`, `status` and `published_at` columns, and a `PostPolicy`.

## 1. Create a resource

```sh
php artisan make:mosaic-resource PostResource --model=Post
```

Resources in `app/Mosaic` are discovered automatically. Describe the fields:

```php
namespace App\Mosaic;

use App\Enums\PostStatus;
use App\Models\Post;
use Mosaic\Fields\DateTime;
use Mosaic\Fields\Enum;
use Mosaic\Fields\Id;
use Mosaic\Fields\Markdown;
use Mosaic\Fields\Text;
use Mosaic\Resource;

class PostResource extends Resource
{
    public static string $model = Post::class;

    public static string $title = 'title';

    public static ?string $defaultSort = '-published_at';

    public function fields(): array
    {
        return [
            Id::make(),
            Text::make('title')->required()->max(200)->searchable()->sortable(),
            Markdown::make('body')->nullable()->hideFromIndex(),
            Enum::make('status', PostStatus::class)->required()->filterable(),
            DateTime::make('published_at')->nullable()->sortable()->filterable(),
        ];
    }
}
```

## 2. Authorize it

Every endpoint calls the model's Policy. Without a Policy the request is denied, so create one:

```sh
php artisan make:policy PostPolicy --model=Post
```

## 3. Call the API

```http
GET /api/posts?filter[status]=draft&sort=-published_at&page[size]=10
POST /api/posts
PATCH /api/posts/1
DELETE /api/posts/1
```

```json
{
  "data": [{ "id": 1, "title": "Hello", "status": "draft", "published_at": null }],
  "meta": { "current_page": 1, "per_page": 10, "total": 1, "last_page": 1, "from": 1, "to": 1 },
  "links": { "first": "…", "prev": null, "next": null, "last": "…" }
}
```

## 4. Generate the contract

```sh
php artisan mosaic:openapi --output=openapi.json
php artisan mosaic:schema --output=schema.json
npx mosaic generate --input schema.json --output resources/js/mosaic.ts
```

## 5. Add the panel

```tsx
import { createClient } from "@mosaickit/client";
import { createBrowserRouter, MosaicPanel, xsrfHeaders } from "@mosaickit/react";
import type { MosaicResources } from "./mosaic";

const client = createClient<MosaicResources>({
  baseUrl: "/api",
  credentials: "same-origin",
  headers: () => xsrfHeaders(),
});

export function Admin() {
  return <MosaicPanel client={client} router={createBrowserRouter()} basePath="/admin" />;
}
```

The panel reads the schema from `GET /api/mosaic/schema` and renders lists, forms, details, relations, actions and metrics for every resource the user can see. See [Panel with Inertia](../../panel/inertia/) for the embedded mode.
