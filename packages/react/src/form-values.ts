import {
  MosaicError,
  type MosaicFieldSchema,
  type MosaicResourceSchema,
  MosaicValidationError,
} from "@mosaickit/client";
import type { FormMode } from "./field-input.tsx";
import { isFile, isRecord } from "./field-value.tsx";
import type { PanelLabels } from "./labels.ts";
import { isToMany, type PanelRecord } from "./list-query.ts";

export type FormValues = Record<string, unknown>;

export function formFields(fields: MosaicFieldSchema[], mode: FormMode): MosaicFieldSchema[] {
  return fields.filter(
    (field) => field.visibility[mode] && !field.readonly && !isToMany(field) && field.type !== "id",
  );
}

export function resourceFormFields(
  resource: MosaicResourceSchema,
  mode: FormMode,
): MosaicFieldSchema[] {
  return formFields(resource.fields, mode);
}

export function initialValues(fields: MosaicFieldSchema[], record?: PanelRecord): FormValues {
  const values: FormValues = {};

  for (const field of fields) {
    if (record === undefined) {
      if ("default" in field) {
        values[field.attribute] = field.default;
      } else if (field.type === "boolean") {
        values[field.attribute] = false;
      }
      continue;
    }
    if (field.type === "password" || !(field.attribute in record)) {
      continue;
    }
    const value = record[field.attribute];
    values[field.attribute] = field.type === "belongsTo" && isRecord(value) ? value.id : value;
  }

  return values;
}

function normalize(field: MosaicFieldSchema, value: unknown): unknown {
  if (value === "" && (field.nullable || field.type === "password")) {
    return field.type === "password" ? undefined : null;
  }
  if (field.type === "morphTo" && typeof value === "object" && value !== null && "id" in value) {
    return value.id === null || value.id === undefined ? null : value;
  }
  return value;
}

export function toPayload(
  fields: MosaicFieldSchema[],
  values: FormValues,
  dirty?: ReadonlySet<string>,
): Record<string, unknown> {
  const payload: Record<string, unknown> = {};

  for (const field of fields) {
    if (!(field.attribute in values) || (dirty !== undefined && !dirty.has(field.attribute))) {
      continue;
    }
    const value = normalize(field, values[field.attribute]);
    if (value === undefined || isFile(value)) {
      continue;
    }
    payload[field.attribute] = value;
  }

  return payload;
}

export function fieldErrors(error: unknown, prefix = ""): Record<string, string> {
  if (!(error instanceof MosaicValidationError)) {
    return {};
  }
  const messages: Record<string, string> = {};
  for (const [key, list] of Object.entries(error.errors as Record<string, string[]>)) {
    if (!key.startsWith(prefix)) {
      continue;
    }
    const attribute = key.slice(prefix.length).split(".")[0] ?? "";
    const [message] = list;
    if (attribute !== "" && message !== undefined && messages[attribute] === undefined) {
      messages[attribute] = message;
    }
  }
  return messages;
}

export function errorMessage(error: unknown, labels: PanelLabels): string {
  if (error instanceof MosaicValidationError) {
    return labels.validationFailed;
  }
  if (error instanceof MosaicError && error.status === 403) {
    return labels.forbidden;
  }
  if (error instanceof MosaicError && error.message !== "") {
    return error.message;
  }
  return labels.requestFailed;
}
