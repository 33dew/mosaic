import {
  createClient,
  createFortifyClient,
  type FortifyClient,
  type MosaicClient,
} from "@mosaickit/client";
import { type MosaicTheme, xsrfHeaders } from "@mosaickit/react";
import { QueryClient } from "@tanstack/react-query";
import { currentLocale } from "./locale.tsx";

export function createPanelClient(baseUrl: string): MosaicClient {
  return createClient({
    baseUrl,
    credentials: "same-origin",
    headers: () => xsrfHeaders(),
    locale: currentLocale,
  });
}

export const queryClient: QueryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } },
});

export const fortify: FortifyClient = createFortifyClient({
  credentials: "same-origin",
  headers: () => xsrfHeaders(),
});

export const brand: string = import.meta.env.VITE_APP_NAME ?? "Mosaic";

export const theme: MosaicTheme = {
  accent: { light: "#0B7A6A", dark: "#0F7F70" },
  radius: 8,
};
