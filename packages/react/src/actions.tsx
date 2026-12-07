import type {
  ActionResult,
  MosaicActionSchema,
  MosaicKey,
  MosaicResourceSchema,
} from "@mosaickit/client";
import { AlertDialog, Button, type ButtonProps, Modal, toast } from "@tesseraui/react";
import { type FormEvent, type ReactElement, useId, useState } from "react";
import { usePanel } from "./context.tsx";
import { FieldsForm } from "./fields-form.tsx";
import {
  errorMessage,
  type FormValues,
  fieldErrors,
  formFields,
  initialValues,
  toPayload,
} from "./form-values.ts";

export type ActionTarget = { id: MosaicKey } | { ids: MosaicKey[] };

export function handleActionResult(result: ActionResult): void {
  switch (result.type) {
    case "message":
      toast.success(result.message);
      break;
    case "danger":
      toast.error(result.message);
      break;
    case "redirect":
      window.location.assign(result.url);
      break;
    case "download": {
      const anchor = document.createElement("a");
      anchor.href = result.url;
      anchor.download = result.filename;
      anchor.rel = "noopener";
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      break;
    }
  }
}

export interface ActionButtonProps {
  resource: MosaicResourceSchema;
  action: MosaicActionSchema;
  target: ActionTarget;
  onDone?: () => void;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
}

export function ActionButton({
  resource,
  action,
  target,
  onDone,
  variant = "secondary",
  size,
}: ActionButtonProps): ReactElement {
  const { hooks, labels } = usePanel();
  const [open, setOpen] = useState(false);
  const mutation = hooks.useAction(resource.key, action.key);
  const fields = formFields(action.fields, "creation");

  const run = async (values: FormValues): Promise<boolean> => {
    try {
      const payload = toPayload(fields, values);
      const result = await mutation.mutateAsync({
        ...target,
        ...(fields.length > 0 ? { fields: payload } : {}),
      });
      handleActionResult(result);
      onDone?.();
      return true;
    } catch (error) {
      toast.error(errorMessage(error, labels));
      return false;
    }
  };

  const button = (
    <Button
      variant={variant}
      size={size}
      loading={mutation.isPending && !open}
      onClick={() => {
        if (fields.length === 0 && action.confirmation === null) {
          void run({});
        } else {
          mutation.reset();
          setOpen(true);
        }
      }}
    >
      {action.name}
    </Button>
  );

  if (fields.length === 0) {
    return (
      <>
        {button}
        <AlertDialog
          open={open}
          onOpenChange={setOpen}
          variant="primary"
          title={action.name}
          description={action.confirmation ?? undefined}
          confirmLabel={labels.run}
          cancelLabel={labels.cancel}
          onConfirm={() => run({})}
        />
      </>
    );
  }

  return (
    <>
      {button}
      {open ? (
        <ActionModal
          action={action}
          error={mutation.error}
          pending={mutation.isPending}
          onClose={() => setOpen(false)}
          onSubmit={async (values) => {
            if (await run(values)) {
              setOpen(false);
            }
          }}
        />
      ) : null}
    </>
  );
}

interface ActionModalProps {
  action: MosaicActionSchema;
  error: unknown;
  pending: boolean;
  onClose: () => void;
  onSubmit: (values: FormValues) => Promise<void>;
}

function ActionModal({
  action,
  error,
  pending,
  onClose,
  onSubmit,
}: ActionModalProps): ReactElement {
  const { labels } = usePanel();
  const formId = useId();
  const fields = formFields(action.fields, "creation");
  const [values, setValues] = useState<FormValues>(() => initialValues(fields));

  return (
    <Modal
      open
      onOpenChange={(next) => {
        if (!next) {
          onClose();
        }
      }}
      title={action.name}
      description={action.confirmation ?? undefined}
      closeLabel={labels.close}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {labels.cancel}
          </Button>
          <Button type="submit" form={formId} variant="primary" loading={pending}>
            {labels.run}
          </Button>
        </>
      }
    >
      <form
        id={formId}
        noValidate
        onSubmit={(event: FormEvent<HTMLFormElement>) => {
          event.preventDefault();
          void onSubmit(values);
        }}
      >
        <FieldsForm
          fields={fields}
          values={values}
          errors={fieldErrors(error, "fields.")}
          mode="creation"
          onChange={(attribute, value) =>
            setValues((current) => ({ ...current, [attribute]: value }))
          }
        />
      </form>
    </Modal>
  );
}
