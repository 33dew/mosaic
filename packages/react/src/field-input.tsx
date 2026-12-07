import type { MosaicClient, MosaicFieldSchema, MosaicResourceSchema } from "@mosaickit/client";
import {
  Button,
  Combobox,
  type ComboboxOption,
  DatePicker,
  DateTimePicker,
  Field,
  FileDrop,
  fromDateTime,
  Link,
  NumberField,
  PasswordField,
  parseISODate,
  Select,
  Switch,
  Textarea,
  TextField,
  toDate,
  toISODate,
  type ValidationMessage,
} from "@tesseraui/react";
import type { ReactElement } from "react";
import { usePanel } from "./context.tsx";
import { isFile, isRecord } from "./field-value.tsx";
import type { PanelLabels } from "./labels.ts";
import { type PanelRecord, recordTitle } from "./list-query.ts";
import { moneyFormat, moneyFormatOptions, toMajorUnits, toMinorUnits } from "./money.ts";

export type FormMode = "creation" | "update";

export interface FieldInputProps {
  field: MosaicFieldSchema;
  value: unknown;
  onChange: (value: unknown) => void;
  mode: FormMode;
  error?: string | undefined;
  initial?: unknown;
}

export function fileAccept(field: MosaicFieldSchema): string | undefined {
  const rules = field.rules.creation;
  const mimes = rules.find((rule) => rule.startsWith("mimes:"));
  if (mimes !== undefined) {
    return mimes
      .slice(6)
      .split(",")
      .map((extension) => `.${extension}`)
      .join(",");
  }
  return field.type === "image" ? "image/*" : undefined;
}

export function fileMaxSize(field: MosaicFieldSchema): number | undefined {
  const max = field.rules.creation.find((rule) => rule.startsWith("max:"));
  const kilobytes = max === undefined ? Number.NaN : Number(max.slice(4));
  return Number.isFinite(kilobytes) ? kilobytes * 1024 : undefined;
}

export function relatedOptions(
  client: MosaicClient,
  related: MosaicResourceSchema,
): (query: string, context: { signal: AbortSignal }) => Promise<ComboboxOption[]> {
  return async (query) => {
    const search = query.trim();
    const page = await client.resource(related.key).list({
      ...(related.searchable && search !== "" ? { search } : {}),
      page: { size: 20 },
    });
    return page.data.map((record) => ({
      value: String(record.id),
      label: recordTitle(related, record as PanelRecord),
    }));
  };
}

function initialOption(
  related: MosaicResourceSchema | undefined,
  initial: unknown,
): ComboboxOption[] {
  if (isRecord(initial)) {
    return [{ value: String(initial.id), label: recordTitle(related, initial) }];
  }
  return [];
}

function keyFor(related: MosaicResourceSchema | undefined, value: string): string | number {
  return related?.key_type === "integer" && /^\d+$/.test(value) ? Number(value) : value;
}

function dateTimeValue(value: unknown) {
  if (typeof value !== "string" || value === "") {
    return null;
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : fromDateTime(date);
}

function dateValidation(labels: PanelLabels): { validationMessage?: ValidationMessage } {
  return labels.tessera.dateValidation === null
    ? {}
    : { validationMessage: labels.tessera.dateValidation };
}

export function FieldInput({
  field,
  value,
  onChange,
  mode,
  error,
  initial,
}: FieldInputProps): ReactElement {
  const { client, labels, locale, resource } = usePanel();
  const required = mode === "creation" ? field.required : false;
  const invalid = error !== undefined;
  const common = { invalid, required, disabled: field.readonly };
  let control: ReactElement;
  let description: string | undefined;

  switch (field.type) {
    case "textarea":
    case "markdown":
      control = (
        <Textarea
          {...common}
          value={typeof value === "string" ? value : ""}
          onValueChange={onChange}
        />
      );
      break;
    case "password":
      description = mode === "update" ? labels.passwordHint : undefined;
      control = (
        <PasswordField
          {...common}
          toggleLabel={labels.showPassword}
          autoComplete="new-password"
          value={typeof value === "string" ? value : ""}
          onValueChange={onChange}
        />
      );
      break;
    case "integer":
    case "number":
      control = (
        <NumberField
          {...common}
          locale={locale}
          incrementLabel={labels.increase}
          decrementLabel={labels.decrease}
          value={typeof value === "number" ? value : null}
          step={field.type === "integer" ? 1 : undefined}
          onValueChange={(next) => onChange(next)}
        />
      );
      break;
    case "money": {
      const format = moneyFormat(field);
      control = (
        <NumberField
          {...common}
          locale={locale}
          formatOptions={moneyFormatOptions(format)}
          incrementLabel={labels.increase}
          decrementLabel={labels.decrease}
          value={typeof value === "number" ? toMajorUnits(value, format) : null}
          step={1}
          onValueChange={(next) => onChange(next === null ? null : toMinorUnits(next, format))}
        />
      );
      break;
    }
    case "boolean":
      control = (
        <Switch
          disabled={field.readonly}
          checked={value === true}
          onCheckedChange={(checked) => onChange(checked)}
        />
      );
      break;
    case "date":
      control = (
        <DatePicker
          {...common}
          locale={locale}
          labels={labels.tessera.datePicker}
          {...dateValidation(labels)}
          value={typeof value === "string" ? parseISODate(value.slice(0, 10)) : null}
          onValueChange={(next) => onChange(next === null ? null : toISODate(next))}
        />
      );
      break;
    case "datetime":
      control = (
        <DateTimePicker
          {...common}
          locale={locale}
          labels={labels.tessera.dateTimePicker}
          {...dateValidation(labels)}
          value={dateTimeValue(value)}
          onValueChange={(next) =>
            onChange(next === null ? null : toDate(next, next).toISOString())
          }
        />
      );
      break;
    case "enum":
      control = (
        <Select
          {...common}
          options={(field.options ?? []).map((option) => ({
            value: String(option.value),
            label: option.label,
          }))}
          value={value === null || value === undefined ? null : String(value)}
          onValueChange={(next: string | null) =>
            onChange(field.options?.find((option) => String(option.value) === next)?.value ?? null)
          }
        />
      );
      break;
    case "belongsTo": {
      const related = field.resource === undefined ? undefined : resource(field.resource);
      control =
        related === undefined ? (
          <TextField
            {...common}
            value={value === null || value === undefined ? "" : String(value)}
            onValueChange={(next) => onChange(next === "" ? null : next)}
          />
        ) : (
          <Combobox
            {...common}
            labels={labels.tessera.combobox}
            options={initialOption(related, initial)}
            defaultInputValue={initialOption(related, initial)[0]?.label ?? ""}
            loadOptions={relatedOptions(client, related)}
            value={value === null || value === undefined ? null : String(value)}
            onValueChange={(next) => onChange(next === null ? null : keyFor(related, next))}
          />
        );
      break;
    }
    case "morphTo":
      control = <MorphToInput field={field} value={value} onChange={onChange} invalid={invalid} />;
      break;
    case "file":
    case "image":
      control = <FileInput field={field} value={value} onChange={onChange} invalid={invalid} />;
      break;
    default:
      control = (
        <TextField
          {...common}
          type={field.type === "email" ? "email" : "text"}
          value={
            typeof value === "string"
              ? value
              : value === null || value === undefined
                ? ""
                : String(value)
          }
          onValueChange={onChange}
        />
      );
  }

  return (
    <Field label={field.label} required={required} error={error} description={description}>
      {control}
    </Field>
  );
}

interface CompositeInputProps {
  field: MosaicFieldSchema;
  value: unknown;
  onChange: (value: unknown) => void;
  invalid: boolean;
}

function MorphToInput({ field, value, onChange, invalid }: CompositeInputProps): ReactElement {
  const { client, labels, resource } = usePanel();
  const current =
    typeof value === "object" && value !== null && "type" in value && "id" in value
      ? { type: typeof value.type === "string" ? value.type : null, id: value.id }
      : { type: null, id: null };
  const types = field.types ?? [];
  const related = current.type === null ? undefined : resource(current.type);

  return (
    <div className="mosaic-morph">
      <Select
        aria-label={labels.morphType}
        invalid={invalid}
        options={types.map((type) => ({
          value: type,
          label: resource(type)?.singular_label ?? type,
        }))}
        value={current.type}
        onValueChange={(next: string | null) =>
          onChange(next === null ? null : { type: next, id: null })
        }
      />
      {related === undefined ? null : (
        <Combobox
          key={related.key}
          labels={labels.tessera.combobox}
          aria-label={related.singular_label}
          invalid={invalid}
          loadOptions={relatedOptions(client, related)}
          value={current.id === null || current.id === undefined ? null : String(current.id)}
          onValueChange={(next) =>
            onChange(next === null ? null : { type: related.key, id: keyFor(related, next) })
          }
        />
      )}
    </div>
  );
}

function FileInput({ field, value, onChange, invalid }: CompositeInputProps): ReactElement {
  const { labels } = usePanel();

  return (
    <div className="mosaic-file">
      {isFile(value) ? (
        <p>
          {labels.currentFile}:{" "}
          <Link href={value.url} target="_blank" rel="noreferrer">
            {value.path.split("/").at(-1)}
          </Link>
        </p>
      ) : null}
      {value instanceof Blob ? <p>{value instanceof File ? value.name : field.label}</p> : null}
      <FileDrop
        invalid={invalid}
        label={labels.dropFile}
        browseLabel={labels.browseFiles}
        accept={fileAccept(field)}
        maxSize={fileMaxSize(field)}
        onFilesAdded={(accepted) => {
          const [file] = accepted;
          if (file !== undefined) {
            onChange(file);
          }
        }}
      />
      {field.nullable && value !== null && value !== undefined ? (
        <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
          {labels.removeFile}
        </Button>
      ) : null}
    </div>
  );
}
