import type { MosaicFilterOperator, MosaicMetricType } from "./schema.ts";

export type MosaicKey = string | number;

export interface MosaicIncludeDefinition {
  resource: string;
  nullable: boolean;
}

export interface MosaicRelationDefinition {
  resource: string;
  type: "hasMany" | "belongsToMany" | "morphMany";
  pivot: object | null;
  pivotInput: object;
}

export interface MosaicActionDefinition {
  fields: object;
  bulk: boolean;
  single: boolean;
}

export interface MosaicResourceDefinition {
  key: MosaicKey;
  record: { id: MosaicKey };
  create: object;
  update: object;
  includes: Record<string, MosaicIncludeDefinition>;
  filters: Record<string, MosaicFilterOperator>;
  sorts: string;
  relations: Record<string, MosaicRelationDefinition>;
  actions: Record<string, MosaicActionDefinition>;
  metrics: Record<string, MosaicMetricType>;
  softDeletes: boolean;
}

export type MosaicResourceMap = Record<string, MosaicResourceDefinition>;

export interface MosaicFile {
  path: string;
  url: string;
}

export interface MosaicRecordAbilities {
  view: boolean;
  update: boolean;
  delete: boolean;
  restore: boolean;
  force_delete: boolean;
}

export interface MosaicMorphReference<TType extends string = string> {
  type: TType | null;
  id: MosaicKey;
}

export type IncludeKey<D extends MosaicResourceDefinition> = keyof D["includes"] & string;

export type WithIncludes<
  R extends MosaicResourceMap,
  D extends MosaicResourceDefinition,
  I extends IncludeKey<D>,
> = [I] extends [never]
  ? D["record"]
  : Omit<D["record"], I> & {
      [P in I]: D["includes"][P] extends { resource: infer T; nullable: infer N }
        ? T extends keyof R
          ? N extends true
            ? R[T]["record"] | null
            : R[T]["record"]
          : never
        : never;
    };

export type FilterScalar = string | number | boolean;

export type FilterCondition<O extends MosaicFilterOperator> =
  | FilterScalar
  | FilterScalar[]
  | { [K in O]?: K extends "in" | "nin" ? FilterScalar[] : FilterScalar };

export type MosaicFilters<D extends MosaicResourceDefinition> = {
  [F in keyof D["filters"]]?: FilterCondition<D["filters"][F]>;
} & (D["softDeletes"] extends true ? { trashed?: "with" | "only" | "without" } : unknown);

export type SortValue<S extends string> = S | `-${S}`;

export interface RecordParams<D extends MosaicResourceDefinition, I extends IncludeKey<D>> {
  include?: readonly I[];
  fields?: Readonly<Record<string, readonly string[]>>;
  abilities?: boolean;
}

export interface QueryParams<D extends MosaicResourceDefinition, I extends IncludeKey<D>>
  extends RecordParams<D, I> {
  filter?: MosaicFilters<D>;
  sort?: SortValue<D["sorts"]> | readonly SortValue<D["sorts"]>[];
  search?: string;
}

export interface ListParams<D extends MosaicResourceDefinition, I extends IncludeKey<D>>
  extends QueryParams<D, I> {
  page?: { size?: number; number?: number };
}

export interface CursorParams<D extends MosaicResourceDefinition, I extends IncludeKey<D>>
  extends QueryParams<D, I> {
  page?: { size?: number; cursor?: string | null };
}

export interface PageMeta {
  current_page: number;
  per_page: number;
  total: number;
  last_page: number;
  from: number | null;
  to: number | null;
}

export interface PageLinks {
  first: string;
  prev: string | null;
  next: string | null;
  last: string;
}

export interface CursorMeta {
  per_page: number;
  next_cursor: string | null;
  prev_cursor: string | null;
}

export interface CursorLinks {
  prev: string | null;
  next: string | null;
}

export interface Page<T> {
  data: T[];
  meta: PageMeta;
  links: PageLinks;
}

export interface CursorPage<T> {
  data: T[];
  meta: CursorMeta;
  links: CursorLinks;
}

export type ActionResult =
  | { type: "message" | "danger"; message: string }
  | { type: "redirect"; url: string }
  | { type: "download"; url: string; filename: string };

export interface PivotChanges<K extends MosaicKey = MosaicKey> {
  attached: K[];
  detached: K[];
  updated: K[];
}

export type RelationItem<
  R extends MosaicResourceMap,
  Rel extends MosaicRelationDefinition,
  I extends string,
> = Rel["resource"] extends keyof R
  ? WithIncludes<R, R[Rel["resource"]], I & IncludeKey<R[Rel["resource"]]>> &
      (Rel["pivot"] extends object ? { pivot: Rel["pivot"] } : unknown)
  : never;

export interface MetricValueResult {
  type: "value";
  range: number | null;
  value: number;
  previous: number | null;
}

export interface MetricTrendPoint {
  date: string;
  value: number;
}

export interface MetricTrendResult {
  type: "trend";
  range: number;
  value: number;
  series: MetricTrendPoint[];
}

export interface MetricPartitionItem {
  key: string | number | null;
  label: string;
  value: number;
}

export interface MetricPartitionResult {
  type: "partition";
  range: number | null;
  items: MetricPartitionItem[];
}

export type MetricResult<T extends MosaicMetricType = MosaicMetricType> = Extract<
  MetricValueResult | MetricTrendResult | MetricPartitionResult,
  { type: T }
>;

export interface MetricParams {
  range?: number;
}

export interface SearchResult {
  resource: string;
  id: MosaicKey;
  title: string;
}
