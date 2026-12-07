---
title: TanStack Query hooks
description: Typed hooks for lists, records, mutations, relations, actions, metrics and search.
sidebar:
  order: 2
---

```ts
import { createMosaicHooks } from "@mosaickit/client/react-query";
import { client } from "./client";

export const mosaic = createMosaicHooks(client);
```

```tsx
function Drafts() {
  const posts = mosaic.useList("posts", { filter: { status: "draft" }, sort: "-published_at" });
  const publish = mosaic.useUpdate("posts");

  return posts.data?.data.map((post) => (
    <button key={post.id} onClick={() => publish.mutate({ id: post.id, data: { status: "published" } })}>
      {post.title}
    </button>
  ));
}
```

| Hook | Purpose |
| --- | --- |
| `useList`, `useCursorList` (infinite query), `useRecord` | reads |
| `useRelationList` | nested to-many relation |
| `useCreate`, `useUpdate`, `useDelete`, `useRestore`, `useForceDelete` | writes |
| `useAttach`, `useDetach`, `useSync` | `BelongsToMany` changes |
| `useAction` | run an action |
| `useMetric`, `useSearch` | metrics and global search |

Query keys start with `["mosaic", resource, …]`, and every mutation invalidates its whole resource, so lists and records refresh after a write. TanStack Query 5 and React 19 are optional peer dependencies used only by this subpath.

## Fortify

`createFortifyClient()` wraps the JSON endpoints of Laravel Fortify (login, two-factor challenge, password reset and confirmation, password update, enabling and confirming two-factor authentication, recovery codes) for apps that build their own sign-in screens. The panel's ready-made screens use it too, see [Authentication](../../panel/authentication/).
