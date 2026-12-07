import { router, usePage } from "@inertiajs/react";
import type { MosaicRouter } from "./router.ts";

export const inertiaRouter: MosaicRouter = {
  useUrl: () => usePage().url,
  navigate: (url, options = {}) => {
    router.visit(url, { replace: options.replace === true, preserveState: true });
  },
};
