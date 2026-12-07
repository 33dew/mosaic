import type {
  MosaicFieldSchema,
  MosaicMetricSchema,
  MosaicResourceSchema,
  MosaicSchema,
} from "../../src/index.ts";

function field(
  attribute: string,
  type: MosaicFieldSchema["type"],
  overrides: Partial<MosaicFieldSchema> = {},
): MosaicFieldSchema {
  return {
    attribute,
    type,
    label: attribute,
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

const id = field("id", "id", {
  readonly: true,
  sortable: true,
  filters: ["eq", "in"],
  visibility: { index: true, detail: true, creation: false, update: false },
});

const toMany = {
  readonly: true,
  visibility: { index: false, detail: false, creation: false, update: false },
};

function resource(
  key: string,
  typeName: string,
  fields: MosaicFieldSchema[],
  overrides: Partial<MosaicResourceSchema> = {},
): MosaicResourceSchema {
  return {
    key,
    type_name: typeName,
    label: typeName,
    singular_label: typeName,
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
    abilities: null,
    ...overrides,
  };
}

function metric(
  key: string,
  type: MosaicMetricSchema["type"],
  overrides: Partial<MosaicMetricSchema> = {},
): MosaicMetricSchema {
  return {
    key,
    name: key,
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

export const blogSchema: MosaicSchema = {
  resources: [
    resource(
      "posts",
      "Post",
      [
        id,
        field("title", "text", {
          required: true,
          sortable: true,
          searchable: true,
          filters: ["eq", "like"],
        }),
        field("body", "markdown", {
          nullable: true,
          visibility: { index: false, detail: true, creation: true, update: true },
        }),
        field("status", "enum", {
          required: true,
          default: "draft",
          filters: ["eq", "in"],
          options: [
            { value: "draft", label: "Draft" },
            { value: "published", label: "Published" },
          ],
        }),
        field("views", "integer", { sortable: true, filters: ["gte", "lte"] }),
        field("price", "money", {
          nullable: true,
          filters: ["gte", "lte"],
          meta: { currency: "EUR", decimals: 2 },
        }),
        field("internal_note", "text", { nullable: true, conditional: true }),
        field("author", "belongsTo", { required: true, resource: "users", filters: ["eq"] }),
        field("editor", "belongsTo", { nullable: true, resource: "users" }),
        field("cover", "image", { nullable: true }),
        field("published_at", "datetime", { nullable: true, sortable: true }),
        field("tags", "belongsToMany", {
          ...toMany,
          resource: "tags",
          filters: ["eq", "in"],
          pivot_fields: [
            field("position", "integer", { nullable: true }),
            field("featured", "boolean", { required: true }),
          ],
        }),
        field("comments", "hasMany", { ...toMany, resource: "comments" }),
      ],
      {
        soft_deletes: true,
        searchable: true,
        globally_searchable: true,
        metrics: [
          metric("total-posts", "value", { dashboard: true }),
          metric("posts-per-day", "trend", { ranges: [7, 30], default_range: 7 }),
          metric("posts-by-status", "partition"),
        ],
        actions: [
          {
            key: "publish-posts",
            name: "Publish posts",
            bulk: true,
            single: true,
            confirmation: null,
            conditional: false,
            fields: [],
          },
          {
            key: "feature-post",
            name: "Feature post",
            bulk: false,
            single: true,
            confirmation: "Sure?",
            conditional: false,
            fields: [field("note", "text", { required: true }), field("boost", "integer")],
          },
        ],
      },
    ),
    resource("users", "User", [
      id,
      field("name", "text", { required: true }),
      field("password", "password", {
        visibility: { index: false, detail: false, creation: true, update: true },
      }),
    ]),
    resource("tags", "Tag", [id, field("name", "text", { required: true })], {
      key_type: "string",
    }),
    resource("comments", "Comment", [
      id,
      field("body", "textarea", { required: true }),
      field("commentable", "morphTo", { types: ["posts", "comments"] }),
    ]),
  ],
};
