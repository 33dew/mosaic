export type MosaicContext = "index" | "detail" | "creation" | "update";

export type MosaicFilterOperator =
  | "eq"
  | "neq"
  | "gt"
  | "gte"
  | "lt"
  | "lte"
  | "in"
  | "nin"
  | "null"
  | "like";

export type MosaicFieldType =
  | "id"
  | "text"
  | "textarea"
  | "markdown"
  | "email"
  | "password"
  | "integer"
  | "number"
  | "money"
  | "boolean"
  | "date"
  | "datetime"
  | "enum"
  | "belongsTo"
  | "hasMany"
  | "belongsToMany"
  | "morphTo"
  | "morphMany"
  | "file"
  | "image";

export interface MosaicEnumOption {
  value: string | number;
  label: string;
}

export interface MosaicFieldSchema {
  attribute: string;
  type: MosaicFieldType | (string & {});
  label: string;
  required: boolean;
  nullable: boolean;
  readonly: boolean;
  conditional: boolean;
  sortable: boolean;
  searchable: boolean;
  filters: MosaicFilterOperator[];
  visibility: Record<MosaicContext, boolean>;
  rules: { creation: string[]; update: string[] };
  default?: string | number | boolean | null;
  resource?: string;
  options?: MosaicEnumOption[];
  types?: string[];
  pivot_fields?: MosaicFieldSchema[];
  meta?: Record<string, unknown>;
}

export interface MosaicActionSchema {
  key: string;
  name: string;
  bulk: boolean;
  single: boolean;
  confirmation: string | null;
  conditional: boolean;
  fields: MosaicFieldSchema[];
}

export type MosaicMetricType = "value" | "trend" | "partition";

export interface MosaicMetricSchema {
  key: string;
  name: string;
  type: MosaicMetricType;
  ranges: number[];
  default_range: number | null;
  format: string | null;
  prefix: string | null;
  suffix: string | null;
  dashboard: boolean;
  conditional: boolean;
}

export interface MosaicAbilities {
  view_any: boolean;
  create: boolean;
  export: boolean;
}

export interface MosaicResourceSchema {
  key: string;
  type_name: string;
  label: string;
  singular_label: string;
  title: string;
  key_type: "integer" | "string";
  default_sort: string | null;
  per_page: number;
  soft_deletes: boolean;
  searchable: boolean;
  globally_searchable: boolean;
  fields: MosaicFieldSchema[];
  actions: MosaicActionSchema[];
  metrics: MosaicMetricSchema[];
  abilities: MosaicAbilities | null;
}

export interface MosaicSchema {
  resources: MosaicResourceSchema[];
}

export interface MosaicHealth {
  status: "ok";
}
