import "@tesseraui/react/styles.css";
import "@mosaickit/react/styles.css";
import "../css/demo.css";
import { createBrowserRouter, MosaicPanel } from "@mosaickit/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { brand, createPanelClient, fortify, queryClient, theme } from "./client.ts";
import { currentLocale, LocaleSwitcher } from "./locale.tsx";

const element = document.getElementById("app");

if (element !== null) {
  createRoot(element).render(
    <StrictMode>
      <MosaicPanel
        client={createPanelClient(element.dataset.api ?? "/api")}
        router={createBrowserRouter()}
        queryClient={queryClient}
        basePath="/spa"
        title={`${brand} (SPA)`}
        auth={{ client: fortify }}
        locale={currentLocale()}
        theme={theme}
        topbarEnd={<LocaleSwitcher />}
      />
    </StrictMode>,
  );
}
