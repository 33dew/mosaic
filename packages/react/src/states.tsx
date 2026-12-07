import { Button, EmptyState } from "@tesseraui/react";
import type { ReactElement } from "react";
import { usePanel } from "./context.tsx";
import { errorMessage } from "./form-values.ts";

export interface LoadErrorProps {
  error: unknown;
  onRetry?: () => void;
}

export function LoadError({ error, onRetry }: LoadErrorProps): ReactElement {
  const { labels } = usePanel();

  return (
    <EmptyState
      title={labels.loadError}
      description={errorMessage(error, labels)}
      actions={
        onRetry === undefined ? undefined : (
          <Button variant="secondary" onClick={onRetry}>
            {labels.retry}
          </Button>
        )
      }
    />
  );
}

export function NotFound(): ReactElement {
  const { labels } = usePanel();

  return <EmptyState title={labels.notFound} description={labels.notFoundDescription} />;
}

export function Forbidden(): ReactElement {
  const { labels } = usePanel();

  return <EmptyState title={labels.forbidden} />;
}
