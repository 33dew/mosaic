import type {
  FortifyClient,
  MosaicClient,
  MosaicResourceMap,
  MosaicResourceSchema,
  MosaicSchema,
} from "@mosaickit/client";
import { createMosaicHooks, type MosaicHooks } from "@mosaickit/client/react-query";
import {
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useMemo,
  useRef,
} from "react";
import type { AuthLabels, PanelLabels } from "./labels.ts";
import type { ListState } from "./list-query.ts";
import type { MosaicRouter } from "./router.ts";
import { createPaths, type PanelPaths } from "./routes.ts";

export type PanelHooks = MosaicHooks<MosaicResourceMap>;

export interface PanelAuth {
  client: FortifyClient;
  loginUrl?: string;
  labels?: Partial<AuthLabels>;
}

export interface PanelContextValue {
  client: MosaicClient;
  hooks: PanelHooks;
  schema: MosaicSchema;
  router: MosaicRouter;
  paths: PanelPaths;
  labels: PanelLabels;
  locale: string | undefined;
  auth: PanelAuth | null;
  resource(key: string): MosaicResourceSchema | undefined;
  listStates: Map<string, ListState>;
  navigate(url: string): void;
}

const PanelContext = createContext<PanelContextValue | null>(null);

export interface PanelProviderProps {
  client: MosaicClient;
  schema: MosaicSchema;
  router: MosaicRouter;
  basePath: string;
  labels: PanelLabels;
  locale?: string | undefined;
  auth?: PanelAuth | undefined;
  children: ReactNode;
}

export function PanelProvider({
  client,
  schema,
  router,
  basePath,
  labels,
  locale,
  auth,
  children,
}: PanelProviderProps): ReactElement {
  const listStates = useRef(new Map<string, ListState>()).current;
  const hooks = useMemo(() => createMosaicHooks(client), [client]);
  const value = useMemo<PanelContextValue>(() => {
    const resources = new Map(schema.resources.map((resource) => [resource.key, resource]));
    return {
      client,
      hooks,
      schema,
      router,
      paths: createPaths(basePath),
      labels,
      locale,
      auth: auth ?? null,
      resource: (key) => resources.get(key),
      listStates,
      navigate: (url) => router.navigate(url),
    };
  }, [client, hooks, schema, router, basePath, labels, locale, auth, listStates]);

  return <PanelContext.Provider value={value}>{children}</PanelContext.Provider>;
}

export function usePanel(): PanelContextValue {
  const value = useContext(PanelContext);
  if (value === null) {
    throw new Error("Mosaic panel components must be rendered inside <MosaicPanel>.");
  }
  return value;
}
