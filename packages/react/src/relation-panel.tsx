import type { MosaicFieldSchema, MosaicKey, MosaicResourceSchema, Page } from "@mosaickit/client";
import { keepPreviousData } from "@tanstack/react-query";
import { AlertDialog, Button, Combobox, Field, Heading, Modal, toast } from "@tesseraui/react";
import { type FormEvent, type ReactElement, useId, useMemo, useState } from "react";
import { usePanel } from "./context.tsx";
import { relatedOptions } from "./field-input.tsx";
import { FieldsForm } from "./fields-form.tsx";
import {
  errorMessage,
  type FormValues,
  fieldErrors,
  formFields,
  initialValues,
  toPayload,
} from "./form-values.ts";
import {
  includableFields,
  indexFields,
  initialListState,
  type ListState,
  type PanelRecord,
  toKeys,
  toListQuery,
} from "./list-query.ts";
import { ResourceGrid } from "./resource-grid.tsx";

export interface RelationPanelProps {
  resource: MosaicResourceSchema;
  record: PanelRecord;
  field: MosaicFieldSchema;
}

export function RelationPanel({
  resource,
  record,
  field,
}: RelationPanelProps): ReactElement | null {
  const { resource: lookup } = usePanel();
  const related = field.resource === undefined ? undefined : lookup(field.resource);
  return related === undefined ? null : (
    <RelationList resource={resource} record={record} field={field} related={related} />
  );
}

function RelationList({
  resource,
  record,
  field,
  related,
}: RelationPanelProps & { related: MosaicResourceSchema }): ReactElement {
  const { hooks, labels, resource: lookup } = usePanel();
  const [state, setState] = useState<ListState>(() => initialListState(related));
  const [attaching, setAttaching] = useState(false);
  const [detaching, setDetaching] = useState<{ ids: MosaicKey[]; done: () => void } | null>(null);
  const fields = useMemo(() => indexFields(related), [related]);
  const include = includableFields(fields, (key) => lookup(key) !== undefined);
  const query = toListQuery(related, state, include);
  const list = hooks.useRelationList(resource.key, record.id, field.attribute, query, {
    placeholderData: keepPreviousData,
  });
  const detach = hooks.useDetach(resource.key, field.attribute);
  const pivotFields = useMemo(
    () => (field.pivot_fields ?? []).filter((pivot) => pivot.visibility.index),
    [field],
  );
  const manageable = field.type === "belongsToMany" && record._abilities?.update === true;
  const headingId = useId();

  return (
    <section className="mosaic-relation" aria-labelledby={headingId}>
      <header className="mosaic-page-header">
        <Heading level={2} size="lg" id={headingId}>
          {field.label}
        </Heading>
        {manageable ? (
          <Button variant="secondary" onClick={() => setAttaching(true)}>
            {labels.attach}
          </Button>
        ) : null}
      </header>
      <ResourceGrid
        resource={related}
        fields={fields}
        extraFields={pivotFields}
        state={state}
        onStateChange={setState}
        page={list.data as Page<PanelRecord> | undefined}
        loading={list.isFetching}
        error={list.error}
        onRetry={() => void list.refetch()}
        label={field.label}
        height={400}
        {...(manageable
          ? {
              bulkActions: ({ selectedIds, clearSelection }) => (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() =>
                    setDetaching({ ids: toKeys(related, selectedIds), done: clearSelection })
                  }
                >
                  {labels.detach}
                </Button>
              ),
            }
          : {})}
      />
      {attaching ? (
        <AttachModal
          resource={resource}
          record={record}
          field={field}
          related={related}
          onClose={() => setAttaching(false)}
        />
      ) : null}
      <AlertDialog
        open={detaching !== null}
        onOpenChange={(open) => {
          if (!open) {
            setDetaching(null);
          }
        }}
        title={labels.detachTitle(detaching?.ids.length ?? 0)}
        confirmLabel={labels.detach}
        cancelLabel={labels.cancel}
        onConfirm={async () => {
          if (detaching === null) {
            return;
          }
          try {
            const changes = await detach.mutateAsync({ id: record.id, ids: detaching.ids });
            toast.success(labels.detached(changes.detached.length));
            detaching.done();
          } catch (error) {
            toast.error(errorMessage(error, labels));
          }
        }}
      />
    </section>
  );
}

interface AttachModalProps extends RelationPanelProps {
  related: MosaicResourceSchema;
  onClose: () => void;
}

function AttachModal({
  resource,
  record,
  field,
  related,
  onClose,
}: AttachModalProps): ReactElement {
  const { client, hooks, labels } = usePanel();
  const formId = useId();
  const attach = hooks.useAttach(resource.key, field.attribute);
  const pivotFields = formFields(field.pivot_fields ?? [], "creation");
  const [ids, setIds] = useState<string[]>([]);
  const [values, setValues] = useState<FormValues>(() => initialValues(pivotFields));
  const errors = fieldErrors(attach.error, "pivot.");
  const idsError = fieldErrors(attach.error).ids;

  const submit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    try {
      const changes = await attach.mutateAsync({
        id: record.id,
        ids: toKeys(related, ids),
        ...(pivotFields.length > 0 ? { pivot: toPayload(pivotFields, values) } : {}),
      });
      toast.success(labels.attached(changes.attached.length + changes.updated.length));
      onClose();
    } catch (error) {
      toast.error(errorMessage(error, labels));
    }
  };

  return (
    <Modal
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
      title={labels.attachTitle(field.label)}
      closeLabel={labels.close}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {labels.cancel}
          </Button>
          <Button type="submit" form={formId} variant="primary" loading={attach.isPending}>
            {labels.attach}
          </Button>
        </>
      }
    >
      <form id={formId} noValidate onSubmit={(event) => void submit(event)}>
        <Field label={related.label} required error={idsError}>
          <Combobox
            multiple
            labels={labels.tessera.combobox}
            invalid={idsError !== undefined}
            loadOptions={relatedOptions(client, related)}
            value={ids}
            onValueChange={setIds}
          />
        </Field>
        <FieldsForm
          fields={pivotFields}
          values={values}
          errors={errors}
          mode="creation"
          onChange={(attribute, value) =>
            setValues((current) => ({ ...current, [attribute]: value }))
          }
        />
      </form>
    </Modal>
  );
}
