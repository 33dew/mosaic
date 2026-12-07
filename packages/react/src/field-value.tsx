import type { MosaicFieldSchema, MosaicFile } from "@mosaickit/client";
import { Badge, Link } from "@tesseraui/react";
import type { ReactElement, ReactNode } from "react";
import { usePanel } from "./context.tsx";
import { PanelLink } from "./link.tsx";
import { type PanelRecord, recordTitle } from "./list-query.ts";
import { formatMoney, moneyFormat } from "./money.ts";

export function isRecord(value: unknown): value is PanelRecord {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    (typeof value.id === "string" || typeof value.id === "number")
  );
}

export function isFile(value: unknown): value is MosaicFile {
  return typeof value === "object" && value !== null && "url" in value && "path" in value;
}

export function enumLabel(field: MosaicFieldSchema, value: unknown): string {
  const option = field.options?.find((candidate) => candidate.value === value);
  return option?.label ?? String(value);
}

export function formatDate(value: string, withTime: boolean, locale?: string): string {
  const date = new Date(withTime ? value : `${value}T00:00:00`);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return withTime
    ? date.toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" })
    : date.toLocaleDateString(locale, { dateStyle: "medium" });
}

function fileName(file: MosaicFile): string {
  return file.path.split("/").at(-1) ?? file.path;
}

export interface FieldValueProps {
  field: MosaicFieldSchema;
  value: unknown;
}

export function FieldValue({ field, value }: FieldValueProps): ReactElement {
  const { labels, locale, paths, resource } = usePanel();
  let content: ReactNode;

  if (value === null || value === undefined || value === "") {
    content = labels.empty;
  } else if (field.type === "boolean") {
    content = (
      <Badge tone={value === true ? "success" : "neutral"}>
        {value === true ? labels.yes : labels.no}
      </Badge>
    );
  } else if (field.type === "enum") {
    content = <Badge>{enumLabel(field, value)}</Badge>;
  } else if ((field.type === "date" || field.type === "datetime") && typeof value === "string") {
    content = <time dateTime={value}>{formatDate(value, field.type === "datetime", locale)}</time>;
  } else if (field.type === "belongsTo") {
    const related = field.resource === undefined ? undefined : resource(field.resource);
    if (isRecord(value)) {
      content =
        related === undefined ? (
          recordTitle(related, value)
        ) : (
          <Link asChild variant="standalone">
            <PanelLink href={paths.detail(related.key, value.id)}>
              {recordTitle(related, value)}
            </PanelLink>
          </Link>
        );
    } else {
      content =
        related === undefined ? (
          `#${String(value)}`
        ) : (
          <Link asChild variant="standalone">
            <PanelLink href={paths.detail(related.key, String(value))}>#{String(value)}</PanelLink>
          </Link>
        );
    }
  } else if (field.type === "morphTo" && typeof value === "object" && "id" in value) {
    const type = "type" in value && typeof value.type === "string" ? value.type : null;
    const related = type === null ? undefined : resource(type);
    const label = `${related?.singular_label ?? type ?? ""} #${String(value.id)}`.trim();
    content =
      related === undefined ? (
        label
      ) : (
        <Link asChild variant="standalone">
          <PanelLink href={paths.detail(related.key, String(value.id))}>{label}</PanelLink>
        </Link>
      );
  } else if ((field.type === "file" || field.type === "image") && isFile(value)) {
    content =
      field.type === "image" ? (
        <a href={value.url} target="_blank" rel="noreferrer">
          <img src={value.url} alt={field.label} className="mosaic-thumbnail" />
        </a>
      ) : (
        <Link href={value.url} target="_blank" rel="noreferrer">
          {fileName(value)}
        </Link>
      );
  } else if (field.type === "money" && typeof value === "number") {
    content = formatMoney(value, moneyFormat(field), locale);
  } else if (typeof value === "number") {
    content = field.type === "id" ? String(value) : value.toLocaleString(locale);
  } else if (typeof value === "object") {
    content = JSON.stringify(value);
  } else {
    content = String(value);
  }

  return <>{content}</>;
}
