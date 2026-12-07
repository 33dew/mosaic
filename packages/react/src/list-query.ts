import type {
  FilterCondition,
  FilterScalar,
  MosaicFieldSchema,
  MosaicFilterOperator,
  MosaicKey,
  MosaicRecordAbilities,
  MosaicResourceSchema,
} from "@mosaickit/client";
import {
  type ColumnFilter,
  type ColumnFilterValue,
  type ColumnVisibility,
  type DataGridColumnType,
  type DataGridSort,
  fromDate,
  type PaginationState,
  toISODate,
} from "@tesseraui/react";
import { moneyFormat, toMinorUnits } from "./money.ts";

export type TrashedFilter = "without" | "with" | "only";

export interface ListState {
  sort: DataGridSort;
  search: string;
  filters: readonly ColumnFilter[];
  pagination: PaginationState;
  trashed: TrashedFilter;
  columnVisibility: ColumnVisibility;
}

export interface PanelRecord {
  id: MosaicKey;
  _abilities?: MosaicRecordAbilities;
  [attribute: string]: unknown;
}

export interface ListQuery {
  sort?: string[];
  search?: string;
  filter?: Record<string, Condition>;
  include?: string[];
  abilities: true;
  page: { number: number; size: number };
}

export type Condition = FilterCondition<MosaicFilterOperator>;

const toMany = new Set(["hasMany", "belongsToMany", "morphMany"]);
const textTypes = new Set(["text", "textarea", "markdown", "email"]);
const numberTypes = new Set(["id", "integer", "number", "money"]);
const dateTypes = new Set(["date", "datetime"]);

export function isToMany(field: MosaicFieldSchema): boolean {
  return toMany.has(field.type);
}

export function parseSort(value: string | null): DataGridSort {
  if (value === null || value === "") {
    return [];
  }
  return value
    .split(",")
    .filter((part) => part !== "")
    .map((part) =>
      part.startsWith("-")
        ? { columnId: part.slice(1), direction: "descending" as const }
        : { columnId: part, direction: "ascending" as const },
    );
}

export function serializeSort(sort: DataGridSort): string[] {
  return sort.map((item) =>
    item.direction === "descending" ? `-${item.columnId}` : item.columnId,
  );
}

export function initialListState(resource: MosaicResourceSchema): ListState {
  return {
    sort: parseSort(resource.default_sort),
    search: "",
    filters: [],
    pagination: { pageIndex: 0, pageSize: resource.per_page },
    trashed: "without",
    columnVisibility: {},
  };
}

export function gridColumnType(field: MosaicFieldSchema): DataGridColumnType {
  if (numberTypes.has(field.type)) {
    return "number";
  }
  if (dateTypes.has(field.type)) {
    return "date";
  }
  if (field.type === "enum") {
    return "enum";
  }
  return field.type === "boolean" ? "boolean" : "text";
}

export function isFilterable(field: MosaicFieldSchema): boolean {
  const operators = new Set(field.filters);
  if (textTypes.has(field.type)) {
    return operators.has("like") || operators.has("eq");
  }
  if (numberTypes.has(field.type) || dateTypes.has(field.type)) {
    return operators.has("gte") || operators.has("lte");
  }
  if (field.type === "enum" || field.type === "boolean") {
    return operators.has("in") || operators.has("eq");
  }
  return false;
}

function rangeBound(field: MosaicFieldSchema, value: unknown): string | number | null {
  if (typeof value === "number") {
    if (!Number.isFinite(value)) {
      return null;
    }
    return field.type === "money" ? toMinorUnits(value, moneyFormat(field)) : value;
  }
  if (value instanceof Date) {
    return field.type === "date" ? toISODate(fromDate(value)) : value.toISOString();
  }
  if (typeof value === "string" && value !== "") {
    return field.type === "date" || field.type === "datetime" ? value.slice(0, 10) : value;
  }
  return null;
}

function scalar(value: unknown): FilterScalar | null {
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean"
    ? value
    : null;
}

export function filterCondition(
  field: MosaicFieldSchema,
  filter: ColumnFilterValue,
): Condition | null {
  const operators = new Set(field.filters);

  switch (filter.type) {
    case "text": {
      const value = filter.value.trim();
      if (value === "") {
        return null;
      }
      if ((filter.operator === "equals" || !operators.has("like")) && operators.has("eq")) {
        return { eq: value };
      }
      return operators.has("like") ? { like: value } : null;
    }
    case "range": {
      const condition: { gte?: FilterScalar; lte?: FilterScalar } = {};
      const min = rangeBound(field, filter.min);
      const max = rangeBound(field, filter.max);
      if (min !== null && operators.has("gte")) {
        condition.gte = min;
      }
      if (max !== null && operators.has("lte")) {
        condition.lte =
          field.type === "datetime" && typeof max === "string" && max.length === 10
            ? `${max}T23:59:59`
            : max;
      }
      return Object.keys(condition).length === 0 ? null : condition;
    }
    case "set": {
      const values = filter.values
        .map(scalar)
        .filter((value): value is FilterScalar => value !== null);
      const known =
        field.type === "boolean" ? 2 : (field.options?.length ?? Number.POSITIVE_INFINITY);
      if (values.length === 0 || (!filter.exclude && values.length >= known)) {
        return null;
      }
      if (filter.exclude) {
        return operators.has("nin") ? { nin: values } : null;
      }
      if (operators.has("in")) {
        return { in: values };
      }
      const [only] = values;
      return values.length === 1 && only !== undefined && operators.has("eq") ? { eq: only } : null;
    }
    default:
      return null;
  }
}

export function indexFields(resource: MosaicResourceSchema): MosaicFieldSchema[] {
  return resource.fields.filter((field) => field.visibility.index && !isToMany(field));
}

export function includableFields(
  fields: MosaicFieldSchema[],
  available: (key: string) => boolean,
): string[] {
  return fields
    .filter(
      (field) =>
        field.type === "belongsTo" && field.resource !== undefined && available(field.resource),
    )
    .map((field) => field.attribute);
}

export function toListQuery(
  resource: MosaicResourceSchema,
  state: ListState,
  include: string[],
): ListQuery {
  const fields = new Map(resource.fields.map((field) => [field.attribute, field]));
  const filter: Record<string, Condition> = {};

  for (const columnFilter of state.filters) {
    const field = fields.get(columnFilter.id);
    const condition = field === undefined ? null : filterCondition(field, columnFilter.value);
    if (condition !== null) {
      filter[columnFilter.id] = condition;
    }
  }
  if (resource.soft_deletes && state.trashed !== "without") {
    filter.trashed = state.trashed;
  }

  const query: ListQuery = {
    abilities: true,
    page: { number: state.pagination.pageIndex + 1, size: state.pagination.pageSize },
  };
  const sort = serializeSort(
    state.sort.filter((item) => fields.get(item.columnId)?.sortable === true),
  );
  if (sort.length > 0) {
    query.sort = sort;
  }
  if (resource.searchable && state.search.trim() !== "") {
    query.search = state.search.trim();
  }
  if (Object.keys(filter).length > 0) {
    query.filter = filter;
  }
  if (include.length > 0) {
    query.include = include;
  }
  return query;
}

export function recordTitle(
  resource: MosaicResourceSchema | undefined,
  record: PanelRecord,
): string {
  const value = resource === undefined ? undefined : record[resource.title];
  return typeof value === "string" || typeof value === "number" ? String(value) : `#${record.id}`;
}

export function toKeys(resource: MosaicResourceSchema, ids: readonly string[]): MosaicKey[] {
  return ids.map((id) => (resource.key_type === "integer" && /^\d+$/.test(id) ? Number(id) : id));
}
