import type { MosaicHealth, MosaicSchema } from "./schema.ts";
import { serializeQuery } from "./serialize.ts";
import { createTransport, type RequestOptions, type TransportOptions } from "./transport.ts";
import type {
  ActionResult,
  CursorPage,
  CursorParams,
  IncludeKey,
  ListParams,
  MetricParams,
  MetricResult,
  MosaicResourceDefinition,
  MosaicResourceMap,
  Page,
  PivotChanges,
  QueryParams,
  RecordParams,
  RelationItem,
  SearchResult,
  WithIncludes,
} from "./types.ts";

export interface MosaicClientOptions extends TransportOptions {
  baseUrl: string;
}

type KeyOf<D extends MosaicResourceDefinition> = D["key"];

export type RelatedKey<
  R extends MosaicResourceMap,
  D extends MosaicResourceDefinition,
  N extends keyof D["relations"],
> = D["relations"][N]["resource"] extends keyof R ? R[D["relations"][N]["resource"]]["key"] : never;

export type RelatedResource<
  R extends MosaicResourceMap,
  D extends MosaicResourceDefinition,
  N extends keyof D["relations"],
> = D["relations"][N]["resource"] extends keyof R ? R[D["relations"][N]["resource"]] : never;

export interface PivotInput<K, P> {
  ids: K[];
  pivot?: P;
}

export interface RelationClient<
  R extends MosaicResourceMap,
  D extends MosaicResourceDefinition,
  N extends keyof D["relations"] & string,
> {
  list<const I extends IncludeKey<RelatedResource<R, D, N>> = never>(
    id: KeyOf<D>,
    params?: ListParams<RelatedResource<R, D, N>, I>,
  ): Promise<Page<RelationItem<R, D["relations"][N], I>>>;
  cursor<const I extends IncludeKey<RelatedResource<R, D, N>> = never>(
    id: KeyOf<D>,
    params?: CursorParams<RelatedResource<R, D, N>, I>,
  ): Promise<CursorPage<RelationItem<R, D["relations"][N], I>>>;
  attach(
    id: KeyOf<D>,
    input: PivotInput<RelatedKey<R, D, N>, D["relations"][N]["pivotInput"]>,
  ): Promise<PivotChanges<RelatedKey<R, D, N>>>;
  detach(id: KeyOf<D>, ids: RelatedKey<R, D, N>[]): Promise<PivotChanges<RelatedKey<R, D, N>>>;
  sync(
    id: KeyOf<D>,
    input: PivotInput<RelatedKey<R, D, N>, D["relations"][N]["pivotInput"]>,
  ): Promise<PivotChanges<RelatedKey<R, D, N>>>;
}

export interface ActionClient<D extends MosaicResourceDefinition, A extends keyof D["actions"]> {
  run(input: { ids: KeyOf<D>[]; fields?: D["actions"][A]["fields"] }): Promise<ActionResult>;
  runOn(id: KeyOf<D>, input?: { fields?: D["actions"][A]["fields"] }): Promise<ActionResult>;
}

export interface ResourceClient<R extends MosaicResourceMap, D extends MosaicResourceDefinition> {
  readonly key: string;
  list<const I extends IncludeKey<D> = never>(
    params?: ListParams<D, I>,
  ): Promise<Page<WithIncludes<R, D, I>>>;
  cursor<const I extends IncludeKey<D> = never>(
    params?: CursorParams<D, I>,
  ): Promise<CursorPage<WithIncludes<R, D, I>>>;
  get<const I extends IncludeKey<D> = never>(
    id: KeyOf<D>,
    params?: RecordParams<D, I>,
  ): Promise<WithIncludes<R, D, I>>;
  create<const I extends IncludeKey<D> = never>(
    data: D["create"],
    params?: RecordParams<D, I>,
  ): Promise<WithIncludes<R, D, I>>;
  update<const I extends IncludeKey<D> = never>(
    id: KeyOf<D>,
    data: D["update"],
    params?: RecordParams<D, I>,
  ): Promise<WithIncludes<R, D, I>>;
  delete(id: KeyOf<D>): Promise<void>;
  restore<const I extends IncludeKey<D> = never>(
    id: KeyOf<D>,
    params?: RecordParams<D, I>,
  ): Promise<WithIncludes<R, D, I>>;
  forceDelete(id: KeyOf<D>): Promise<void>;
  exportUrl(params?: QueryParams<D, never>): string;
  relation<N extends keyof D["relations"] & string>(name: N): RelationClient<R, D, N>;
  action<A extends keyof D["actions"] & string>(key: A): ActionClient<D, A>;
  metric<M extends keyof D["metrics"] & string>(
    key: M,
    params?: MetricParams,
  ): Promise<MetricResult<D["metrics"][M]>>;
}

export interface MosaicClient<R extends MosaicResourceMap = MosaicResourceMap> {
  readonly baseUrl: string;
  health(): Promise<MosaicHealth>;
  schema(): Promise<MosaicSchema>;
  resource<K extends keyof R & string>(key: K): ResourceClient<R, R[K]>;
  search(term: string): Promise<SearchResult[]>;
  request<T>(method: string, path: string, options?: RequestOptions): Promise<T>;
}

function segment(value: string | number): string {
  return encodeURIComponent(String(value));
}

export function createClient<R extends MosaicResourceMap = MosaicResourceMap>(
  options: MosaicClientOptions,
): MosaicClient<R> {
  const baseUrl = options.baseUrl.replace(/\/+$/, "");
  const request = createTransport({ ...options, baseUrl });

  function resource<D extends MosaicResourceDefinition>(key: string): ResourceClient<R, D> {
    const base = `/${segment(key)}`;
    const record = (id: string | number): string => `${base}/${segment(id)}`;

    return {
      key,
      list: (params) => request("GET", base, { query: params, envelope: false }),
      cursor: (params) =>
        request("GET", base, {
          query: { ...params, page: { ...params?.page, cursor: params?.page?.cursor ?? null } },
          envelope: false,
        }),
      get: (id, params) => request("GET", record(id), { query: params }),
      create: (data, params) => request("POST", base, { body: data, query: params }),
      update: (id, data, params) => request("PATCH", record(id), { body: data, query: params }),
      delete: (id) => request("DELETE", record(id)),
      restore: (id, params) => request("POST", `${record(id)}/restore`, { query: params }),
      forceDelete: (id) => request("DELETE", `${record(id)}/force`),
      exportUrl: (params) => `${baseUrl}${base}/export.csv${serializeQuery(params)}`,
      relation: (name) => {
        const path = (id: string | number): string => `${record(id)}/${segment(name)}`;
        return {
          list: (id, params) => request("GET", path(id), { query: params, envelope: false }),
          cursor: (id, params) =>
            request("GET", path(id), {
              query: { ...params, page: { ...params?.page, cursor: params?.page?.cursor ?? null } },
              envelope: false,
            }),
          attach: (id, input) => request("POST", path(id), { body: input }),
          detach: (id, ids) => request("DELETE", path(id), { body: { ids } }),
          sync: (id, input) => request("PUT", path(id), { body: input }),
        };
      },
      action: (actionKey) => ({
        run: (input) => request("POST", `${base}/actions/${segment(actionKey)}`, { body: input }),
        runOn: (id, input = {}) =>
          request("POST", `${record(id)}/actions/${segment(actionKey)}`, { body: input }),
      }),
      metric: (metricKey, params) =>
        request("GET", `${base}/metrics/${segment(metricKey)}`, { query: { ...params } }),
    };
  }

  return {
    baseUrl,
    health: () => request<MosaicHealth>("GET", "/mosaic/health"),
    schema: () => request<MosaicSchema>("GET", "/mosaic/schema"),
    resource: (key) => resource(key),
    search: (term) => request<SearchResult[]>("GET", "/mosaic/search", { query: { search: term } }),
    request,
  };
}
