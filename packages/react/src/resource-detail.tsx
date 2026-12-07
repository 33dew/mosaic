import type { MosaicFieldSchema, MosaicResourceSchema } from "@mosaickit/client";
import {
  AlertDialog,
  Button,
  Card,
  DescriptionList,
  Heading,
  Skeleton,
  toast,
} from "@tesseraui/react";
import { type ReactElement, useState } from "react";
import { ActionButton } from "./actions.tsx";
import { usePanel } from "./context.tsx";
import { FieldValue } from "./field-value.tsx";
import { errorMessage } from "./form-values.ts";
import { PanelLink } from "./link.tsx";
import { includableFields, isToMany, type PanelRecord, recordTitle } from "./list-query.ts";
import { RelationPanel } from "./relation-panel.tsx";
import { LoadError } from "./states.tsx";

export function detailFields(resource: MosaicResourceSchema): MosaicFieldSchema[] {
  return resource.fields.filter((field) => field.visibility.detail && !isToMany(field));
}

export function relationFields(
  resource: MosaicResourceSchema,
  available: (key: string) => boolean,
): MosaicFieldSchema[] {
  return resource.fields.filter(
    (field) => isToMany(field) && field.resource !== undefined && available(field.resource),
  );
}

export interface ResourceDetailProps {
  resource: MosaicResourceSchema;
  id: string;
}

export function ResourceDetail({ resource, id }: ResourceDetailProps): ReactElement {
  const { hooks, resource: lookup } = usePanel();
  const fields = detailFields(resource);
  const include = includableFields(fields, (key) => lookup(key) !== undefined);
  const query = hooks.useRecord(resource.key, id, {
    abilities: true,
    ...(include.length > 0 ? { include } : {}),
  });

  if (query.isPending) {
    return <Skeleton height={320} />;
  }
  if (query.isError) {
    return <LoadError error={query.error} onRetry={() => void query.refetch()} />;
  }

  const record = query.data as PanelRecord;

  return (
    <section className="mosaic-page" aria-labelledby="mosaic-record-title">
      <RecordHeader resource={resource} record={record} />
      <Card className="mosaic-card">
        <DescriptionList
          items={fields.map((field) => ({
            term: field.label,
            description: <FieldValue field={field} value={record[field.attribute]} />,
          }))}
        />
      </Card>
      {relationFields(resource, (key) => lookup(key) !== undefined).map((field) => (
        <RelationPanel key={field.attribute} resource={resource} record={record} field={field} />
      ))}
    </section>
  );
}

type Confirmation = "delete" | "forceDelete" | null;

function RecordHeader({
  resource,
  record,
}: {
  resource: MosaicResourceSchema;
  record: PanelRecord;
}): ReactElement {
  const { hooks, labels, navigate, paths } = usePanel();
  const [confirm, setConfirm] = useState<Confirmation>(null);
  const remove = hooks.useDelete(resource.key);
  const restore = hooks.useRestore(resource.key);
  const forceDelete = hooks.useForceDelete(resource.key);
  const abilities = record._abilities;
  const title = recordTitle(resource, record);
  const single = resource.actions.filter((action) => action.single);

  const destroy = async (permanent: boolean): Promise<void> => {
    try {
      await (permanent ? forceDelete : remove).mutateAsync(record.id);
      toast.success(labels.deleted(resource.singular_label));
      navigate(paths.index(resource.key));
    } catch (error) {
      toast.error(errorMessage(error, labels));
    }
  };

  return (
    <header className="mosaic-page-header">
      <Heading level={1} id="mosaic-record-title">
        {title}
      </Heading>
      <div className="mosaic-toolbar">
        {single.map((action) => (
          <ActionButton
            key={action.key}
            resource={resource}
            action={action}
            target={{ id: record.id }}
          />
        ))}
        {abilities?.restore === true ? (
          <Button
            variant="secondary"
            loading={restore.isPending}
            onClick={() =>
              restore.mutate(record.id, {
                onSuccess: () => toast.success(labels.restored(resource.singular_label)),
                onError: (error) => toast.error(errorMessage(error, labels)),
              })
            }
          >
            {labels.restore}
          </Button>
        ) : null}
        {abilities?.update === true ? (
          <Button asChild variant="primary">
            <PanelLink href={paths.edit(resource.key, record.id)}>{labels.edit}</PanelLink>
          </Button>
        ) : null}
        {abilities?.delete === true ? (
          <Button variant="danger" onClick={() => setConfirm("delete")}>
            {labels.delete}
          </Button>
        ) : null}
        {abilities?.force_delete === true ? (
          <Button variant="danger" onClick={() => setConfirm("forceDelete")}>
            {labels.forceDelete}
          </Button>
        ) : null}
      </div>
      <AlertDialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirm(null);
          }
        }}
        title={labels.deleteTitle(title)}
        description={
          confirm === "forceDelete" ? labels.forceDeleteDescription : labels.deleteDescription
        }
        confirmLabel={confirm === "forceDelete" ? labels.forceDelete : labels.delete}
        cancelLabel={labels.cancel}
        onConfirm={() => destroy(confirm === "forceDelete")}
      />
    </header>
  );
}
