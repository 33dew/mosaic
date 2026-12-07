# @mosaickit/client

Typed API client, TypeScript generator and TanStack Query hooks for [Mosaic](https://33dew.github.io/mosaic) resources.

```sh
npm install @mosaickit/client
```

Generate types from the schema of your Laravel app:

```sh
php artisan mosaic:schema --output=schema.json
npx mosaic generate --input schema.json --output src/mosaic.ts
```

```ts
import { createClient } from "@mosaickit/client";
import type { MosaicResources } from "./mosaic";

const client = createClient<MosaicResources>({ baseUrl: "https://shop.test/api" });

const page = await client.resource("posts").list({
  filter: { status: "draft" },
  sort: ["-published_at"],
  include: ["author"],
});
```

React hooks live in `@mosaickit/client/react-query` and need `@tanstack/react-query`:

```ts
import { createMosaicHooks } from "@mosaickit/client/react-query";

export const mosaic = createMosaicHooks(client);
```

Documentation: https://33dew.github.io/mosaic/client/typescript-client/

## License

MIT
