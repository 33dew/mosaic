import type {
  MosaicActionSchema,
  MosaicFieldSchema,
  MosaicMetricSchema,
  MosaicResourceSchema,
  MosaicSchema,
} from "@mosaickit/client";

export function field(
  attribute: string,
  type: MosaicFieldSchema["type"],
  overrides: Partial<MosaicFieldSchema> = {},
): MosaicFieldSchema {
  return {
    attribute,
    type,
    label: attribute.charAt(0).toUpperCase() + attribute.slice(1).replaceAll("_", " "),
    required: false,
    nullable: false,
    readonly: false,
    conditional: false,
    sortable: false,
    searchable: false,
    filters: [],
    visibility: { index: true, detail: true, creation: true, update: true },
    rules: { creation: [], update: [] },
    ...overrides,
  };
}

export function resource(
  key: string,
  label: string,
  fields: MosaicFieldSchema[],
  overrides: Partial<MosaicResourceSchema> = {},
): MosaicResourceSchema {
  return {
    key,
    type_name: label,
    label,
    singular_label: label.replace(/s$/, ""),
    title: "id",
    key_type: "integer",
    default_sort: null,
    per_page: 25,
    soft_deletes: false,
    searchable: false,
    globally_searchable: false,
    fields,
    actions: [],
    metrics: [],
    abilities: { view_any: true, create: true, export: true },
    ...overrides,
  };
}

const hidden = { index: false, detail: false, creation: false, update: false };
const id = field("id", "id", {
  label: "ID",
  readonly: true,
  sortable: true,
  filters: ["eq", "in", "gte", "lte"],
  visibility: { index: true, detail: true, creation: false, update: false },
});

export function metric(
  key: string,
  name: string,
  type: MosaicMetricSchema["type"],
  overrides: Partial<MosaicMetricSchema> = {},
): MosaicMetricSchema {
  return {
    key,
    name,
    type,
    ranges: [],
    default_range: null,
    format: null,
    prefix: null,
    suffix: null,
    dashboard: false,
    conditional: false,
    ...overrides,
  };
}

export const publish: MosaicActionSchema = {
  key: "publish-posts",
  name: "Publish",
  bulk: true,
  single: true,
  confirmation: "Publish the selected posts?",
  conditional: false,
  fields: [],
};

export const feature: MosaicActionSchema = {
  key: "feature-post",
  name: "Feature",
  bulk: false,
  single: true,
  confirmation: null,
  conditional: false,
  fields: [field("reason", "text", { required: true })],
};

export const posts: MosaicResourceSchema = resource(
  "posts",
  "Posts",
  [
    id,
    field("title", "text", {
      required: true,
      sortable: true,
      searchable: true,
      filters: ["eq", "like"],
    }),
    field("status", "enum", {
      required: true,
      filters: ["eq", "in", "nin"],
      options: [
        { value: "draft", label: "Draft" },
        { value: "published", label: "Published" },
      ],
      default: "draft",
    }),
    field("views", "integer", { sortable: true, filters: ["gte", "lte"] }),
    field("is_featured", "boolean", { filters: ["eq"] }),
    field("published_at", "datetime", { nullable: true, filters: ["gte", "lte"] }),
    field("author", "belongsTo", { required: true, resource: "users", filters: ["eq"] }),
    field("tags", "belongsToMany", {
      resource: "tags",
      readonly: true,
      visibility: hidden,
      pivot_fields: [field("position", "integer", { nullable: true })],
    }),
  ],
  {
    title: "title",
    searchable: true,
    globally_searchable: true,
    soft_deletes: true,
    actions: [publish, feature],
    metrics: [
      metric("total-views", "Total views", "value", {
        ranges: [7, 30],
        default_range: 7,
        dashboard: true,
      }),
      metric("posts-per-day", "Posts per day", "trend", { ranges: [7], default_range: 7 }),
      metric("posts-by-status", "Posts by status", "partition", { dashboard: true }),
    ],
  },
);

export const users: MosaicResourceSchema = resource(
  "users",
  "Users",
  [id, field("name", "text", { searchable: true })],
  {
    title: "name",
    searchable: true,
    globally_searchable: true,
  },
);

export const tags: MosaicResourceSchema = resource("tags", "Tags", [id, field("name", "text")], {
  title: "name",
});

export const schema: MosaicSchema = { resources: [posts, users, tags] };
