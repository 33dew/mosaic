import type { MosaicFieldSchema, MosaicResourceSchema, MosaicSchema } from "./schema.ts";

export interface GenerateOptions {
  importFrom?: string;
}

type Mode = "output" | "creation" | "update";

const toMany = new Set(["hasMany", "belongsToMany", "morphMany"]);
const identifier = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function property(name: string): string {
  return identifier.test(name) ? name : JSON.stringify(name);
}

function literal(value: string | number): string {
  return JSON.stringify(value);
}

function union(values: string[]): string {
  return values.length === 0 ? "never" : values.join(" | ");
}

function keyType(resource: MosaicResourceSchema | undefined): string {
  if (resource === undefined) {
    return "string | number";
  }
  return resource.key_type === "integer" ? "number" : "string";
}

function isToMany(field: MosaicFieldSchema): boolean {
  return toMany.has(field.type);
}

class Generator {
  private readonly resources: Map<string, MosaicResourceSchema>;
  private readonly schema: MosaicSchema;
  private readonly importFrom: string;

  constructor(schema: MosaicSchema, importFrom: string) {
    this.schema = schema;
    this.importFrom = importFrom;
    this.resources = new Map(schema.resources.map((resource) => [resource.key, resource]));
  }

  generate(): string {
    const blocks: string[] = [
      `import type { MosaicFile, MosaicMorphReference, MosaicRecordAbilities } from ${literal(this.importFrom)};`,
    ];

    for (const resource of this.schema.resources) {
      blocks.push(this.recordInterface(resource));
      blocks.push(this.inputInterface(`${resource.type_name}Create`, resource.fields, "creation"));
      blocks.push(this.inputInterface(`${resource.type_name}Update`, resource.fields, "update"));
    }

    blocks.push(this.resourceMap());
    blocks.push(
      `export const mosaicResourceKeys = [${this.schema.resources.map((resource) => literal(resource.key)).join(", ")}] as const;`,
    );

    return `${blocks.join("\n\n")}\n`;
  }

  private recordInterface(resource: MosaicResourceSchema): string {
    const fields = resource.fields.filter(
      (field) =>
        !isToMany(field) &&
        field.attribute !== "id" &&
        (field.visibility.index || field.visibility.detail),
    );
    const lines = [`  id: ${keyType(resource)};`];

    for (const field of fields) {
      const optional = field.conditional || !(field.visibility.index && field.visibility.detail);
      lines.push(
        `  ${property(field.attribute)}${optional ? "?" : ""}: ${this.valueType(field, "output", resource)};`,
      );
    }

    lines.push("  _abilities?: MosaicRecordAbilities;");

    return `export interface ${resource.type_name} {\n${lines.join("\n")}\n}`;
  }

  private inputInterface(
    name: string,
    fields: MosaicFieldSchema[],
    mode: "creation" | "update",
  ): string {
    const writable = this.writable(fields, mode);
    if (writable.length === 0) {
      return `export type ${name} = Record<never, never>;`;
    }
    return `export interface ${name} ${this.inputObject(writable, mode)}`;
  }

  private writable(fields: MosaicFieldSchema[], mode: "creation" | "update"): MosaicFieldSchema[] {
    return fields.filter((field) => !field.readonly && !isToMany(field) && field.visibility[mode]);
  }

  private inputObject(
    fields: MosaicFieldSchema[],
    mode: "creation" | "update",
    indent = "  ",
  ): string {
    const lines = fields.map((field) => {
      const required = mode === "creation" && field.required && !("default" in field);
      return `${indent}${property(field.attribute)}${required ? "" : "?"}: ${this.valueType(field, mode)};`;
    });
    return `{\n${lines.join("\n")}\n${indent.slice(2)}}`;
  }

  private valueType(field: MosaicFieldSchema, mode: Mode, owner?: MosaicResourceSchema): string {
    const related = field.resource === undefined ? undefined : this.resources.get(field.resource);
    let type: string;

    switch (field.type) {
      case "id":
        type = keyType(owner);
        break;
      case "text":
      case "textarea":
      case "markdown":
      case "email":
      case "password":
      case "date":
      case "datetime":
        type = "string";
        break;
      case "integer":
      case "number":
      case "money":
        type = "number";
        break;
      case "boolean":
        type = "boolean";
        break;
      case "enum":
        type = union((field.options ?? []).map((option) => literal(option.value)));
        break;
      case "belongsTo":
        type = keyType(related);
        break;
      case "morphTo": {
        const types = union((field.types ?? []).map(literal));
        type =
          mode === "output"
            ? `MosaicMorphReference<${types}>`
            : `{ type: ${types}; id: string | number }`;
        break;
      }
      case "file":
      case "image":
        type = mode === "output" ? "MosaicFile" : "Blob";
        break;
      default:
        type = "unknown";
    }

    const nullable = field.nullable || (mode === "output" && field.type === "morphTo");
    return nullable && type !== "unknown" ? `${type} | null` : type;
  }

  private resourceMap(): string {
    const entries = this.schema.resources.map((resource) => {
      const name = resource.type_name;
      const fields = resource.fields;
      const includes = fields
        .filter((field) => field.type === "belongsTo" && field.resource !== undefined)
        .map(
          (field) =>
            `      ${property(field.attribute)}: { resource: ${literal(field.resource ?? "")}; nullable: ${field.nullable} };`,
        );
      const filters = fields
        .filter((field) => field.filters.length > 0)
        .map(
          (field) => `      ${property(field.attribute)}: ${union(field.filters.map(literal))};`,
        );
      const sorts = fields
        .filter((field) => field.sortable && !isToMany(field))
        .map((field) => literal(field.attribute));
      const relations = fields
        .filter((field) => isToMany(field) && field.resource !== undefined)
        .map((field) => {
          const pivotFields = field.pivot_fields ?? [];
          const pivot =
            pivotFields.length === 0
              ? "null"
              : `{ ${pivotFields.map((pivotField) => `${property(pivotField.attribute)}: ${this.valueType(pivotField, "output")}`).join("; ")} }`;
          const writable = this.writable(pivotFields, "creation");
          const pivotInput =
            writable.length === 0
              ? "Record<never, never>"
              : `{ ${writable.map((pivotField) => `${property(pivotField.attribute)}${pivotField.required && !("default" in pivotField) ? "" : "?"}: ${this.valueType(pivotField, "creation")}`).join("; ")} }`;
          return [
            `      ${property(field.attribute)}: {`,
            `        resource: ${literal(field.resource ?? "")};`,
            `        type: ${literal(field.type)};`,
            `        pivot: ${pivot};`,
            `        pivotInput: ${pivotInput};`,
            "      };",
          ].join("\n");
        });
      const actions = resource.actions.map((action) => {
        const writable = this.writable(action.fields, "creation");
        const actionFields =
          writable.length === 0
            ? "Record<never, never>"
            : this.inputObject(writable, "creation", "          ");
        return `      ${property(action.key)}: {\n        fields: ${actionFields};\n        bulk: ${action.bulk};\n        single: ${action.single};\n      };`;
      });
      const metrics = resource.metrics.map(
        (metric) => `      ${property(metric.key)}: ${literal(metric.type)};`,
      );
      const block = (lines: string[]): string =>
        lines.length === 0 ? "Record<never, never>" : `{\n${lines.join("\n")}\n    }`;

      return [
        `  ${property(resource.key)}: {`,
        `    key: ${keyType(resource)};`,
        `    record: ${name};`,
        `    create: ${name}Create;`,
        `    update: ${name}Update;`,
        `    includes: ${block(includes)};`,
        `    filters: ${block(filters)};`,
        `    sorts: ${union(sorts)};`,
        `    relations: ${block(relations)};`,
        `    actions: ${block(actions)};`,
        `    metrics: ${block(metrics)};`,
        `    softDeletes: ${resource.soft_deletes};`,
        "  };",
      ].join("\n");
    });

    return `export type MosaicResources = {\n${entries.join("\n")}\n};`;
  }
}

export function generateTypes(schema: MosaicSchema, options: GenerateOptions = {}): string {
  return new Generator(schema, options.importFrom ?? "@mosaickit/client").generate();
}
