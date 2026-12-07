import type { MosaicSchema } from "@mosaickit/client";
import { MosaicPanel } from "@mosaickit/react";
import { inertiaRouter } from "@mosaickit/react/inertia";
import type { ReactElement } from "react";
import { brand, createPanelClient, fortify, queryClient } from "../client.ts";
import { currentLocale, LocaleSwitcher } from "../locale.tsx";

const client = createPanelClient("/api");

export default function Panel({ schema }: { schema: MosaicSchema }): ReactElement {
  return (
    <MosaicPanel
      client={client}
      router={inertiaRouter}
      schema={schema}
      queryClient={queryClient}
      basePath="/admin"
      title={brand}
      auth={{ client: fortify }}
      locale={currentLocale()}
      topbarEnd={<LocaleSwitcher />}
    />
  );
}
