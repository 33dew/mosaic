---
title: Panel as an SPA
description: Run the panel as a standalone single-page app authenticated with Sanctum.
sidebar:
  order: 2
---

The SPA mode renders the same components with the browser's History API. The schema is fetched from `GET /api/mosaic/schema`.

```tsx
import "@tesseraui/react/styles.css";
import "@mosaickit/react/styles.css";
import { createClient } from "@mosaickit/client";
import { createBrowserRouter, MosaicPanel, xsrfHeaders } from "@mosaickit/react";
import { createRoot } from "react-dom/client";

const client = createClient({
  baseUrl: "https://shop.test/api",
  credentials: "include",
  headers: () => xsrfHeaders(),
});

createRoot(document.getElementById("app")!).render(
  <MosaicPanel client={client} router={createBrowserRouter()} basePath="/admin" />,
);
```

## Authentication

- **Same top-level domain:** use Sanctum's SPA authentication. Add the SPA's host to `SANCTUM_STATEFUL_DOMAINS`, call `GET /sanctum/csrf-cookie` before signing in, and send credentials with every request as above.
- **Other origins or native apps:** issue a Sanctum token and pass it in `headers`: `headers: () => ({ Authorization: \`Bearer ${token}\` })`.

The server must answer deep links such as `/admin/products/12/edit` with the SPA's HTML document.

## Props

| Prop | Meaning |
| --- | --- |
| `client` | `MosaicClient` from `@mosaickit/client` |
| `router` | `createBrowserRouter()`, `inertiaRouter` or `createMemoryRouter(url)` for tests |
| `schema` | schema from the server; fetched when omitted |
| `basePath` | URL prefix of the panel, `/admin` by default |
| `title` | brand shown in the sidebar |
| `queryClient` | share a TanStack `QueryClient` with the app |
| `auth` | Fortify client for the account page and sign-out, see [Authentication](../authentication/) |
| `locale` / `labels` | language and text overrides, see [Localization](../../advanced/localization/) |
| `theme` / `appearance` / `appearanceSwitcher` | see [Theming](../theming/) |
| `sidebarFooter` / `topbarEnd` | extra content in the sidebar footer and the top bar; on narrow screens the top bar content, theme switcher and account links move into the navigation drawer |
