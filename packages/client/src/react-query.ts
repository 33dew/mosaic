import {
  type InfiniteData,
  type QueryKey,
  type UseInfiniteQueryResult,
  type UseMutationResult,
  type UseQueryOptions,
  type UseQueryResult,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  RelatedKey as ClientRelatedKey,
  MosaicClient,
  PivotInput,
  RelatedResource,
} from "./client.ts";
import type { MosaicError, MosaicValidationError } from "./errors.ts";
import type {
  ActionResult,
  CursorPage,
  CursorParams,
  IncludeKey,
  ListParams,
  MetricParams,
  MetricResult,
  MosaicKey,
  MosaicResourceMap,
  Page,
  PivotChanges,
  RecordParams,
  RelationItem,
  SearchResult,
  WithIncludes,
} from "./types.ts";

export type MosaicQueryKey = readonly unknown[];

export interface MosaicQueryKeys {
  all: readonly ["mosaic"];
  resource(resource: string): readonly ["mosaic", string];
  list(resource: string, params?: object): MosaicQueryKey;
  cursor(resource: string, params?: object): MosaicQueryKey;
  record(resource: string, id: MosaicKey, params?: object): MosaicQueryKey;
  relation(resource: string, id: MosaicKey, relation: string, params?: object): MosaicQueryKey;
  metric(resource: string, metric: string, params?: object): MosaicQueryKey;
  search(term: string): MosaicQueryKey;
}

export const mosaicKeys: MosaicQueryKeys = {
  all: ["mosaic"],
  resource: (resource) => ["mosaic", resource],
  list: (resource, params = {}) => ["mosaic", resource, "list", params],
  cursor: (resource, params = {}) => ["mosaic", resource, "cursor", params],
  record: (resource, id, params = {}) => ["mosaic", resource, "record", String(id), params],
  relation: (resource, id, relation, params = {}) => [
    "mosaic",
    resource,
    "relation",
    String(id),
    relation,
    params,
  ],
  metric: (resource, metric, params = {}) => ["mosaic", resource, "metric", metric, params],
  search: (term) => ["mosaic", "search", term],
};

export type QueryOptions<T> = Omit<
  UseQueryOptions<T, MosaicError, T, QueryKey>,
  "queryKey" | "queryFn"
>;

type Key<R extends MosaicResourceMap, K extends keyof R> = R[K]["key"];

type RelationName<R extends MosaicResourceMap, K extends keyof R> = keyof R[K]["relations"] &
  string;

type Related<
  R extends MosaicResourceMap,
  K extends keyof R,
  N extends RelationName<R, K>,
> = RelatedResource<R, R[K], N>;

type RelatedKey<
  R extends MosaicResourceMap,
  K extends keyof R,
  N extends RelationName<R, K>,
> = ClientRelatedKey<R, R[K], N>;

export type CursorListParams<
  R extends MosaicResourceMap,
  K extends keyof R,
  I extends IncludeKey<R[K]>,
> = Omit<CursorParams<R[K], I>, "page"> & { page?: { size?: number } };

export interface ActionVariables<
  R extends MosaicResourceMap,
  K extends keyof R,
  A extends keyof R[K]["actions"],
> {
  id?: Key<R, K>;
  ids?: Key<R, K>[];
  fields?: R[K]["actions"][A]["fields"];
}

export interface MosaicHooks<R extends MosaicResourceMap> {
  useList<K extends keyof R & string, const I extends IncludeKey<R[K]> = never>(
    resource: K,
    params?: ListParams<R[K], I>,
    options?: QueryOptions<Page<WithIncludes<R, R[K], I>>>,
  ): UseQueryResult<Page<WithIncludes<R, R[K], I>>, MosaicError>;
  useCursorList<K extends keyof R & string, const I extends IncludeKey<R[K]> = never>(
    resource: K,
    params?: CursorListParams<R, K, I>,
  ): UseInfiniteQueryResult<
    InfiniteData<CursorPage<WithIncludes<R, R[K], I>>, string | null>,
    MosaicError
  >;
  useRecord<K extends keyof R & string, const I extends IncludeKey<R[K]> = never>(
    resource: K,
    id: Key<R, K> | null | undefined,
    params?: RecordParams<R[K], I>,
    options?: QueryOptions<WithIncludes<R, R[K], I>>,
  ): UseQueryResult<WithIncludes<R, R[K], I>, MosaicError>;
  useRelationList<
    K extends keyof R & string,
    N extends RelationName<R, K>,
    const I extends IncludeKey<Related<R, K, N>> = never,
  >(
    resource: K,
    id: Key<R, K> | null | undefined,
    relation: N,
    params?: ListParams<Related<R, K, N>, I>,
    options?: QueryOptions<Page<RelationItem<R, R[K]["relations"][N], I>>>,
  ): UseQueryResult<Page<RelationItem<R, R[K]["relations"][N], I>>, MosaicError>;
  useMetric<K extends keyof R & string, M extends keyof R[K]["metrics"] & string>(
    resource: K,
    metric: M,
    params?: MetricParams,
    options?: QueryOptions<MetricResult<R[K]["metrics"][M]>>,
  ): UseQueryResult<MetricResult<R[K]["metrics"][M]>, MosaicError>;
  useSearch(
    term: string,
    options?: QueryOptions<SearchResult[]>,
  ): UseQueryResult<SearchResult[], MosaicError>;
  useCreate<K extends keyof R & string>(
    resource: K,
  ): UseMutationResult<
    R[K]["record"],
    MosaicError | MosaicValidationError<R[K]["create"]>,
    R[K]["create"]
  >;
  useUpdate<K extends keyof R & string>(
    resource: K,
  ): UseMutationResult<
    R[K]["record"],
    MosaicError | MosaicValidationError<R[K]["update"]>,
    { id: Key<R, K>; data: R[K]["update"] }
  >;
  useDelete<K extends keyof R & string>(
    resource: K,
  ): UseMutationResult<void, MosaicError, Key<R, K>>;
  useRestore<K extends keyof R & string>(
    resource: K,
  ): UseMutationResult<R[K]["record"], MosaicError, Key<R, K>>;
  useForceDelete<K extends keyof R & string>(
    resource: K,
  ): UseMutationResult<void, MosaicError, Key<R, K>>;
  useAction<K extends keyof R & string, A extends keyof R[K]["actions"] & string>(
    resource: K,
    action: A,
  ): UseMutationResult<
    ActionResult,
    MosaicError | MosaicValidationError<R[K]["actions"][A]["fields"]>,
    ActionVariables<R, K, A>
  >;
  useAttach<K extends keyof R & string, N extends RelationName<R, K>>(
    resource: K,
    relation: N,
  ): UseMutationResult<
    PivotChanges<RelatedKey<R, K, N>>,
    MosaicError,
    { id: Key<R, K> } & PivotInput<RelatedKey<R, K, N>, R[K]["relations"][N]["pivotInput"]>
  >;
  useDetach<K extends keyof R & string, N extends RelationName<R, K>>(
    resource: K,
    relation: N,
  ): UseMutationResult<
    PivotChanges<RelatedKey<R, K, N>>,
    MosaicError,
    { id: Key<R, K>; ids: RelatedKey<R, K, N>[] }
  >;
  useSync<K extends keyof R & string, N extends RelationName<R, K>>(
    resource: K,
    relation: N,
  ): UseMutationResult<
    PivotChanges<RelatedKey<R, K, N>>,
    MosaicError,
    { id: Key<R, K> } & PivotInput<RelatedKey<R, K, N>, R[K]["relations"][N]["pivotInput"]>
  >;
}

function useInvalidate(resource: string): () => Promise<void> {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: mosaicKeys.resource(resource) });
}

export function createMosaicHooks<R extends MosaicResourceMap>(
  client: MosaicClient<R>,
): MosaicHooks<R> {
  return {
    useList: (resource, params, options) =>
      useQuery({
        ...options,
        queryKey: mosaicKeys.list(resource, params),
        queryFn: () => client.resource(resource).list(params),
      }),

    useCursorList: (resource, params) =>
      useInfiniteQuery({
        queryKey: mosaicKeys.cursor(resource, params),
        initialPageParam: null as string | null,
        queryFn: ({ pageParam }) =>
          client
            .resource(resource)
            .cursor({ ...params, page: { ...params?.page, cursor: pageParam } }),
        getNextPageParam: (page) => page.meta.next_cursor,
      }),

    useRecord: (resource, id, params, options) =>
      useQuery({
        enabled: id !== null && id !== undefined,
        ...options,
        queryKey: mosaicKeys.record(resource, id ?? "", params),
        queryFn: () => {
          if (id === null || id === undefined) {
            throw new TypeError("A record id is required.");
          }
          return client.resource(resource).get(id, params);
        },
      }),

    useRelationList: (resource, id, relation, params, options) =>
      useQuery({
        enabled: id !== null && id !== undefined,
        ...options,
        queryKey: mosaicKeys.relation(resource, id ?? "", relation, params),
        queryFn: () => {
          if (id === null || id === undefined) {
            throw new TypeError("A record id is required.");
          }
          return client.resource(resource).relation(relation).list(id, params);
        },
      }),

    useMetric: (resource, metric, params, options) =>
      useQuery({
        ...options,
        queryKey: mosaicKeys.metric(resource, metric, params),
        queryFn: () => client.resource(resource).metric(metric, params),
      }),

    useSearch: (term, options) =>
      useQuery({
        enabled: term.trim() !== "",
        ...options,
        queryKey: mosaicKeys.search(term.trim()),
        queryFn: () => client.search(term.trim()),
      }),

    useCreate: (resource) => {
      const invalidate = useInvalidate(resource);
      return useMutation({
        mutationFn: (data) => client.resource(resource).create<never>(data),
        onSuccess: invalidate,
      });
    },

    useUpdate: (resource) => {
      const invalidate = useInvalidate(resource);
      return useMutation({
        mutationFn: ({ id, data }) => client.resource(resource).update<never>(id, data),
        onSuccess: invalidate,
      });
    },

    useDelete: (resource) => {
      const invalidate = useInvalidate(resource);
      return useMutation({
        mutationFn: (id) => client.resource(resource).delete(id),
        onSuccess: invalidate,
      });
    },

    useRestore: (resource) => {
      const invalidate = useInvalidate(resource);
      return useMutation({
        mutationFn: (id) => client.resource(resource).restore<never>(id),
        onSuccess: invalidate,
      });
    },

    useForceDelete: (resource) => {
      const invalidate = useInvalidate(resource);
      return useMutation({
        mutationFn: (id) => client.resource(resource).forceDelete(id),
        onSuccess: invalidate,
      });
    },

    useAction: (resource, action) => {
      const invalidate = useInvalidate(resource);
      return useMutation({
        mutationFn: ({ id, ids, fields }) => {
          const runner = client.resource(resource).action(action);
          const input = fields === undefined ? {} : { fields };
          if (id !== undefined) {
            return runner.runOn(id, input);
          }
          return runner.run({ ids: ids ?? [], ...input });
        },
        onSuccess: invalidate,
      });
    },

    useAttach: (resource, relation) => {
      const invalidate = useInvalidate(resource);
      return useMutation({
        mutationFn: ({ id, ...input }) =>
          client.resource(resource).relation(relation).attach(id, input),
        onSuccess: invalidate,
      });
    },

    useDetach: (resource, relation) => {
      const invalidate = useInvalidate(resource);
      return useMutation({
        mutationFn: ({ id, ids }) => client.resource(resource).relation(relation).detach(id, ids),
        onSuccess: invalidate,
      });
    },

    useSync: (resource, relation) => {
      const invalidate = useInvalidate(resource);
      return useMutation({
        mutationFn: ({ id, ...input }) =>
          client.resource(resource).relation(relation).sync(id, input),
        onSuccess: invalidate,
      });
    },
  };
}
