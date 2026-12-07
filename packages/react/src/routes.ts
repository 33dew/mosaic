export type PanelRoute =
  | { name: "home" }
  | { name: "account" }
  | { name: "index"; resource: string }
  | { name: "create"; resource: string }
  | { name: "detail"; resource: string; id: string }
  | { name: "edit"; resource: string; id: string }
  | { name: "notFound" };

export function normalizeBasePath(basePath: string): string {
  const trimmed = basePath.replace(/\/+$/, "");
  return trimmed.startsWith("/") || trimmed === "" ? trimmed : `/${trimmed}`;
}

export function matchRoute(url: string, basePath: string): PanelRoute {
  const base = normalizeBasePath(basePath);
  const pathname = url.split(/[?#]/, 1)[0] ?? "";
  if (pathname !== base && !pathname.startsWith(`${base}/`)) {
    return { name: "notFound" };
  }
  const segments = pathname
    .slice(base.length)
    .split("/")
    .filter((segment) => segment !== "")
    .map((segment) => decodeURIComponent(segment));
  const [resource, id, action, ...rest] = segments;

  if (rest.length > 0) {
    return { name: "notFound" };
  }
  if (resource === undefined) {
    return { name: "home" };
  }
  if (resource === "-") {
    return id === "account" && action === undefined ? { name: "account" } : { name: "notFound" };
  }
  if (id === undefined) {
    return { name: "index", resource };
  }
  if (id === "new" && action === undefined) {
    return { name: "create", resource };
  }
  if (action === undefined) {
    return { name: "detail", resource, id };
  }
  return action === "edit" ? { name: "edit", resource, id } : { name: "notFound" };
}

export interface PanelPaths {
  home(): string;
  account(): string;
  index(resource: string): string;
  create(resource: string): string;
  detail(resource: string, id: string | number): string;
  edit(resource: string, id: string | number): string;
}

export function createPaths(basePath: string): PanelPaths {
  const base = normalizeBasePath(basePath);
  const segment = (value: string | number): string => encodeURIComponent(String(value));

  return {
    home: () => (base === "" ? "/" : base),
    account: () => `${base}/-/account`,
    index: (resource) => `${base}/${segment(resource)}`,
    create: (resource) => `${base}/${segment(resource)}/new`,
    detail: (resource, id) => `${base}/${segment(resource)}/${segment(id)}`,
    edit: (resource, id) => `${base}/${segment(resource)}/${segment(id)}/edit`,
  };
}
