import type { MosaicClient, MosaicSchema } from "@mosaickit/client";
import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import {
  type BreadcrumbItem,
  Breadcrumbs,
  Button,
  Card,
  EmptyState,
  Heading,
  Sidebar,
  Skeleton,
  ToastProvider,
  Topbar,
  useSidebarState,
} from "@tesseraui/react";
import { type MouseEvent, type ReactElement, type ReactNode, useMemo, useState } from "react";
import { AccountPage, useAccountUser } from "./account.tsx";
import { type PanelAuth, PanelProvider, usePanel } from "./context.tsx";
import { panelLabels } from "./i18n.ts";
import type { PanelLabels } from "./labels.ts";
import { isPlainClick, PanelLink } from "./link.tsx";
import { MetricGrid } from "./metrics.tsx";
import { ResourceDetail } from "./resource-detail.tsx";
import { ResourceFormPage } from "./resource-form.tsx";
import { ResourceIndex } from "./resource-index.tsx";
import type { MosaicRouter } from "./router.ts";
import { matchRoute, normalizeBasePath, type PanelRoute } from "./routes.ts";
import { SearchPalette } from "./search-palette.tsx";
import { Forbidden, NotFound } from "./states.tsx";
import {
  type Appearance,
  AppearanceSwitcher,
  type MosaicTheme,
  ThemeStyle,
  useAppearance,
} from "./theme.tsx";

export interface MosaicPanelProps {
  client: MosaicClient;
  router: MosaicRouter;
  schema?: MosaicSchema;
  basePath?: string;
  title?: ReactNode;
  labels?: Partial<PanelLabels>;
  locale?: string;
  queryClient?: QueryClient;
  auth?: PanelAuth;
  sidebarFooter?: ReactNode;
  topbarEnd?: ReactNode;
  theme?: MosaicTheme;
  appearance?: Appearance;
  appearanceSwitcher?: boolean;
}

export function MosaicPanel({
  queryClient,
  labels,
  locale,
  theme,
  appearance: initialAppearance,
  appearanceSwitcher = true,
  ...props
}: MosaicPanelProps): ReactElement {
  const merged = useMemo(() => ({ ...panelLabels(locale), ...labels }), [labels, locale]);
  const [appearance, setAppearance] = useAppearance(
    initialAppearance,
    appearanceSwitcher || initialAppearance !== undefined,
  );
  const switcher = appearanceSwitcher ? (
    <AppearanceSwitcher value={appearance} onChange={setAppearance} labels={merged} />
  ) : null;
  const [fallbackClient] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } }),
  );

  return (
    <QueryClientProvider client={queryClient ?? fallbackClient}>
      {theme === undefined ? null : <ThemeStyle theme={theme} />}
      <ToastProvider
        label={merged.notifications}
        dismissLabel={merged.dismissNotification}
        undoLabel={merged.undo}
      >
        <SchemaGate {...props} labels={merged} locale={locale} switcher={switcher} />
      </ToastProvider>
    </QueryClientProvider>
  );
}

function SchemaGate({
  client,
  router,
  schema,
  basePath = "/admin",
  labels: merged,
  locale,
  auth,
  ...shell
}: Omit<
  MosaicPanelProps,
  "queryClient" | "labels" | "theme" | "appearance" | "appearanceSwitcher"
> & {
  labels: PanelLabels;
  switcher: ReactNode;
}): ReactElement {
  const query = useQuery({
    queryKey: ["mosaic", "__schema"],
    queryFn: () => client.schema(),
    enabled: schema === undefined,
    staleTime: Number.POSITIVE_INFINITY,
  });
  const resolved = schema ?? query.data;

  if (resolved === undefined) {
    return (
      <div className="mosaic-loading">
        {query.isError ? (
          <EmptyState title={merged.loadError} />
        ) : (
          <Skeleton height={240} aria-label={merged.loadError} />
        )}
      </div>
    );
  }

  return (
    <PanelProvider
      client={client}
      schema={resolved}
      router={router}
      basePath={normalizeBasePath(basePath)}
      labels={merged}
      locale={locale}
      auth={auth}
    >
      <PanelShell basePath={basePath} {...shell} />
    </PanelProvider>
  );
}

function crumbs(route: PanelRoute, panel: ReturnType<typeof usePanel>): BreadcrumbItem[] {
  const { labels, paths } = panel;
  const items: BreadcrumbItem[] = [{ label: labels.home, href: paths.home() }];
  if (route.name === "account") {
    items.push({ label: labels.account });
  }
  if (!("resource" in route)) {
    return items;
  }
  const resource = panel.resource(route.resource);
  if (resource === undefined) {
    return items;
  }
  items.push({ label: resource.label, href: paths.index(resource.key) });
  if (route.name === "create") {
    items.push({ label: labels.create(resource.singular_label) });
  }
  if (route.name === "detail" || route.name === "edit") {
    items.push({ label: `#${route.id}`, href: paths.detail(resource.key, route.id) });
  }
  if (route.name === "edit") {
    items.push({ label: labels.edit });
  }
  const last = items.at(-1);
  if (last !== undefined) {
    delete last.href;
  }
  return items;
}

interface PanelShellProps {
  basePath: string;
  title?: ReactNode;
  sidebarFooter?: ReactNode;
  topbarEnd?: ReactNode;
  switcher: ReactNode;
}

function PanelShell({
  basePath,
  title = "Mosaic",
  sidebarFooter,
  topbarEnd,
  switcher,
}: PanelShellProps): ReactElement {
  const panel = usePanel();
  const { labels, navigate, paths, router, schema } = panel;
  const url = router.useUrl();
  const route = matchRoute(url, basePath);
  const active = "resource" in route ? route.resource : null;
  const controls = (
    <>
      {topbarEnd}
      {switcher}
      <AccountMenu />
    </>
  );

  return (
    <Sidebar.Provider className="mosaic-panel">
      <Sidebar.Root aria-label={labels.navigation} drawerTitle={labels.navigation}>
        <Sidebar.Header>
          <PanelLink href={paths.home()} className="mosaic-brand">
            {title}
          </PanelLink>
        </Sidebar.Header>
        <Sidebar.Content>
          <Sidebar.Section label={labels.resources}>
            {schema.resources.map((resource) => (
              <Sidebar.Item key={resource.key} asChild active={resource.key === active}>
                <PanelLink href={paths.index(resource.key)}>{resource.label}</PanelLink>
              </Sidebar.Item>
            ))}
          </Sidebar.Section>
        </Sidebar.Content>
        <PanelSidebarFooter controls={controls}>{sidebarFooter}</PanelSidebarFooter>
      </Sidebar.Root>
      <Sidebar.Inset>
        <Topbar>
          <Sidebar.Trigger labels={labels.sidebar} />
          <Breadcrumbs
            aria-label={labels.breadcrumbs}
            items={crumbs(route, panel)}
            onNavigate={(item, event) => {
              if (item.href === undefined || (isMouseEvent(event) && !isPlainClick(event))) {
                return;
              }
              event.preventDefault();
              navigate(item.href);
            }}
          />
          <Topbar.Spacer />
          <SearchPalette />
          <TopbarControls controls={controls} />
        </Topbar>
        <main className="mosaic-main">
          <Page route={route} />
        </main>
      </Sidebar.Inset>
    </Sidebar.Provider>
  );
}

function isMouseEvent(event: MouseEvent | Event): event is MouseEvent {
  return "button" in event;
}

function Page({ route }: { route: PanelRoute }): ReactElement {
  const panel = usePanel();

  if (route.name === "home") {
    return <Home />;
  }
  if (route.name === "notFound") {
    return <NotFound />;
  }
  if (route.name === "account") {
    return panel.auth === null ? <NotFound /> : <AccountPage />;
  }
  const resource = panel.resource(route.resource);
  if (resource === undefined) {
    return <NotFound />;
  }
  switch (route.name) {
    case "index":
      return <ResourceIndex key={resource.key} resource={resource} />;
    case "create":
      if (resource.abilities?.create === false) {
        return <Forbidden />;
      }
      return <ResourceFormPage key={`${resource.key}:new`} resource={resource} />;
    case "detail":
      return (
        <ResourceDetail key={`${resource.key}:${route.id}`} resource={resource} id={route.id} />
      );
    case "edit":
      return (
        <ResourceFormPage key={`${resource.key}:${route.id}`} resource={resource} id={route.id} />
      );
  }
}

function Home(): ReactElement {
  const { labels, paths, schema } = usePanel();
  const metrics = schema.resources.flatMap((resource) =>
    resource.metrics.filter((metric) => metric.dashboard).map((metric) => ({ resource, metric })),
  );

  if (schema.resources.length === 0) {
    return <EmptyState title={labels.noResources} />;
  }

  return (
    <section className="mosaic-page" aria-labelledby="mosaic-home-title">
      <header className="mosaic-page-header">
        <Heading level={1} id="mosaic-home-title">
          {labels.home}
        </Heading>
      </header>
      <MetricGrid metrics={metrics} />
      <Heading level={2} size="lg">
        {labels.resources}
      </Heading>
      <p>{labels.homeDescription}</p>
      <ul className="mosaic-home-grid">
        {schema.resources.map((resource) => (
          <li key={resource.key}>
            <Card className="mosaic-card">
              <PanelLink href={paths.index(resource.key)}>{resource.label}</PanelLink>
            </Card>
          </li>
        ))}
      </ul>
    </section>
  );
}

function TopbarControls({ controls }: { controls: ReactNode }): ReactNode {
  const { mode } = useSidebarState();
  return mode === "drawer" ? null : controls;
}

function PanelSidebarFooter({
  children,
  controls,
}: {
  children?: ReactNode;
  controls: ReactNode;
}): ReactElement | null {
  const { mode } = useSidebarState();
  const drawer = mode === "drawer";
  if (children === undefined && !drawer) {
    return null;
  }
  return (
    <Sidebar.Footer>
      {children}
      {drawer ? <div className="mosaic-drawer-controls">{controls}</div> : null}
    </Sidebar.Footer>
  );
}

function AccountMenu(): ReactElement | null {
  const { auth } = usePanel();
  return auth === null ? null : <AccountLinks auth={auth} />;
}

function AccountLinks({ auth }: { auth: PanelAuth }): ReactElement {
  const { labels, paths } = usePanel();
  const user = useAccountUser(auth.client);

  const signOut = async (): Promise<void> => {
    await auth.client.logout().catch(() => undefined);
    window.location.assign(auth.loginUrl ?? "/login");
  };

  return (
    <>
      <Button asChild variant="ghost" size="sm">
        <PanelLink href={paths.account()}>{user.data?.name ?? labels.account}</PanelLink>
      </Button>
      <Button variant="ghost" size="sm" onClick={() => void signOut()}>
        {labels.signOut}
      </Button>
    </>
  );
}
