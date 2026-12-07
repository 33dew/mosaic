# @mosaickit/react

Admin panel for [Mosaic](https://33dew.github.io/mosaic), rendered from the schema of your Laravel resources with [Tessera](https://github.com/33dew/tessera) components. Works embedded through Inertia or as a standalone SPA.

```sh
npm install @mosaickit/react @mosaickit/client @tanstack/react-query @tesseraui/react
```

```tsx
import "@tesseraui/react/styles.css";
import "@mosaickit/react/styles.css";
import { createClient } from "@mosaickit/client";
import { createBrowserRouter, MosaicPanel, xsrfHeaders } from "@mosaickit/react";

const client = createClient({
  baseUrl: "/api",
  credentials: "include",
  headers: () => xsrfHeaders(),
});

export function Admin() {
  return <MosaicPanel client={client} router={createBrowserRouter()} basePath="/admin" />;
}
```

For the Inertia mode use `inertiaRouter` from `@mosaickit/react/inertia` and pass the schema from the server.

Documentation: https://33dew.github.io/mosaic/panel/inertia/

## License

MIT
