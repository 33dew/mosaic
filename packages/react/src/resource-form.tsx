import type { MosaicResourceSchema } from "@mosaickit/client";
import { Button, Card, Heading, Skeleton, toast } from "@tesseraui/react";
import { type FormEvent, type ReactElement, useState } from "react";
import { usePanel } from "./context.tsx";
import type { FormMode } from "./field-input.tsx";
import { FieldsForm } from "./fields-form.tsx";
import {
  errorMessage,
  type FormValues,
  fieldErrors,
  initialValues,
  resourceFormFields,
  toPayload,
} from "./form-values.ts";
import { PanelLink } from "./link.tsx";
import { includableFields, type PanelRecord, recordTitle } from "./list-query.ts";
import { LoadError } from "./states.tsx";

export interface ResourceFormProps {
  resource: MosaicResourceSchema;
  id?: string;
}

export function ResourceFormPage({ resource, id }: ResourceFormProps): ReactElement {
  const { hooks, resource: lookup } = usePanel();
  const fields = resourceFormFields(resource, "update");
  const include = includableFields(fields, (key) => lookup(key) !== undefined);
  const query = hooks.useRecord(resource.key, id, include.length > 0 ? { include } : {});

  if (id === undefined) {
    return <ResourceForm resource={resource} mode="creation" />;
  }
  if (query.isPending) {
    return <Skeleton height={320} />;
  }
  if (query.isError) {
    return <LoadError error={query.error} onRetry={() => void query.refetch()} />;
  }
  return (
    <ResourceForm
      key={String(query.data.id)}
      resource={resource}
      mode="update"
      record={query.data as PanelRecord}
    />
  );
}

interface ResourceFormInnerProps {
  resource: MosaicResourceSchema;
  mode: FormMode;
  record?: PanelRecord;
}

function ResourceForm({ resource, mode, record }: ResourceFormInnerProps): ReactElement {
  const { hooks, labels, navigate, paths } = usePanel();
  const fields = resourceFormFields(resource, mode);
  const [values, setValues] = useState<FormValues>(() => initialValues(fields, record));
  const [dirty, setDirty] = useState<ReadonlySet<string>>(() => new Set());
  const create = hooks.useCreate(resource.key);
  const update = hooks.useUpdate(resource.key);
  const mutation = mode === "creation" ? create : update;
  const errors = fieldErrors(mutation.error);
  const cancelHref =
    record === undefined ? paths.index(resource.key) : paths.detail(resource.key, record.id);

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    try {
      const saved =
        record === undefined
          ? await create.mutateAsync(toPayload(fields, values))
          : await update.mutateAsync({ id: record.id, data: toPayload(fields, values, dirty) });
      toast.success(
        record === undefined
          ? labels.created(resource.singular_label)
          : labels.saved(resource.singular_label),
      );
      navigate(paths.detail(resource.key, saved.id));
    } catch (error) {
      toast.error(errorMessage(error, labels));
    }
  };

  return (
    <form className="mosaic-page" noValidate onSubmit={(event) => void submit(event)}>
      <header className="mosaic-page-header">
        <Heading level={1}>
          {record === undefined
            ? labels.create(resource.singular_label)
            : recordTitle(resource, record)}
        </Heading>
      </header>
      <Card className="mosaic-card">
        <FieldsForm
          fields={fields}
          values={values}
          errors={errors}
          mode={mode}
          initial={record}
          onChange={(attribute, value) => {
            setValues((current) => ({ ...current, [attribute]: value }));
            setDirty((current) => new Set(current).add(attribute));
          }}
        />
      </Card>
      <footer className="mosaic-form-actions">
        <Button type="submit" variant="primary" loading={mutation.isPending}>
          {labels.save}
        </Button>
        <Button asChild variant="ghost">
          <PanelLink href={cancelHref}>{labels.cancel}</PanelLink>
        </Button>
      </footer>
    </form>
  );
}
