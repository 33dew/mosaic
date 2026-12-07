import "@tesseraui/react/styles.css";
import "@mosaickit/react/styles.css";
import "../css/demo.css";
import { createInertiaApp } from "@inertiajs/react";
import { ThemeStyle } from "@mosaickit/react";
import type { ComponentType } from "react";
import { createRoot } from "react-dom/client";
import { theme } from "./client.ts";

const pages = import.meta.glob<{ default: ComponentType }>("./pages/**/*.tsx", { eager: true });

void createInertiaApp({
  resolve: (name) => {
    const page = pages[`./pages/${name}.tsx`];
    if (page === undefined) {
      throw new Error(`Unknown page ${name}`);
    }
    return page;
  },
  setup({ el, App, props }) {
    createRoot(el).render(
      <>
        <ThemeStyle theme={theme} />
        <App {...props} />
      </>,
    );
  },
});
