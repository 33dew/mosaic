import type { MosaicFieldSchema } from "@mosaickit/client";
import type { ReactElement } from "react";
import { FieldInput, type FormMode } from "./field-input.tsx";
import type { FormValues } from "./form-values.ts";

export interface FieldsFormProps {
  fields: MosaicFieldSchema[];
  values: FormValues;
  errors: Record<string, string>;
  mode: FormMode;
  onChange: (attribute: string, value: unknown) => void;
  initial?: Record<string, unknown> | undefined;
}

export function FieldsForm({
  fields,
  values,
  errors,
  mode,
  onChange,
  initial,
}: FieldsFormProps): ReactElement {
  return (
    <div className="mosaic-fields">
      {fields.map((field) => (
        <FieldInput
          key={field.attribute}
          field={field}
          mode={mode}
          value={values[field.attribute]}
          initial={initial?.[field.attribute]}
          error={errors[field.attribute]}
          onChange={(value) => onChange(field.attribute, value)}
        />
      ))}
    </div>
  );
}
