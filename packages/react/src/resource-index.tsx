import type { MosaicResourceSchema, Page } from "@mosaickit/client";
import { keepPreviousData } from "@tanstack/react-query";
import { Button, Heading, Select } from "@tesseraui/react";
import { type ReactElement, useMemo, useState } from "react";
import { ActionButton } from "./actions.tsx";
import { usePanel } from "./context.tsx";
import { PanelLink } from "./link.tsx";
import {
  includableFields,
  indexFields,
  initialListState,
  type ListState,
  type PanelRecord,
  type TrashedFilter,
  toKeys,
  toListQuery,
} from "./list-query.ts";
import { MetricGrid } from "./metrics.tsx";
import { ResourceGrid } from "./resource-grid.tsx";

export interface ResourceIndexProps {
  resource: MosaicResourceSchema;
}

export function ResourceIndex({ resource }: ResourceIndexProps): ReactElement {
  const { client, hooks, labels, listStates, paths, resource: lookup } = usePanel();
  const [state, setState] = useState<ListState>(
    () => listStates.get(resource.key) ?? initialListState(resource),
  );
  const fields = useMemo(() => indexFields(resource), [resource]);
  const include = includableFields(fields, (key) => lookup(key) !== undefined);
  const query = toListQuery(resource, state, include);
  const list = hooks.useList(resource.key, query, { placeholderData: keepPreviousData });
  const bulk = resource.actions.filter((action) => action.bulk);
  const abilities = resource.abilities;
  const { page: _page, abilities: _abilities, include: _include, ...exportQuery } = query;

  const update = (next: ListState): void => {
    listStates.set(resource.key, next);
    setState(next);
  };

  return (
    <section className="mosaic-page" aria-labelledby={`mosaic-${resource.key}-title`}>
      <header className="mosaic-page-header">
        <Heading level={1} id={`mosaic-${resource.key}-title`}>
          {resource.label}
        </Heading>
        {abilities?.create === true ? (
          <Button asChild variant="primary">
            <PanelLink href={paths.create(resource.key)}>
              {labels.create(resource.singular_label)}
            </PanelLink>
          </Button>
        ) : null}
      </header>
      <MetricGrid metrics={resource.metrics.map((metric) => ({ resource, metric }))} />
      <ResourceGrid
        resource={resource}
        fields={fields}
        state={state}
        onStateChange={update}
        page={list.data as Page<PanelRecord> | undefined}
        loading={list.isFetching}
        error={list.error}
        onRetry={() => void list.refetch()}
        label={resource.label}
        toolbar={
          <>
            {resource.soft_deletes ? (
              <div className="mosaic-toolbar-select">
                <Select
                  aria-label={labels.trashed}
                  options={(["without", "with", "only"] as const).map((value) => ({
                    value,
                    label: labels.trashedOptions[value],
                  }))}
                  value={state.trashed}
                  onValueChange={(value: string | null) =>
                    update({
                      ...state,
                      trashed: (value ?? "without") as TrashedFilter,
                      pagination: { ...state.pagination, pageIndex: 0 },
                    })
                  }
                />
              </div>
            ) : null}
            {abilities?.export === true ? (
              <Button asChild variant="secondary">
                <a href={client.resource(resource.key).exportUrl(exportQuery)} download>
                  {labels.export}
                </a>
              </Button>
            ) : null}
          </>
        }
        {...(bulk.length > 0
          ? {
              bulkActions: ({ selectedIds, clearSelection }) =>
                bulk.map((action) => (
                  <ActionButton
                    key={action.key}
                    resource={resource}
                    action={action}
                    size="sm"
                    target={{ ids: toKeys(resource, selectedIds) }}
                    onDone={clearSelection}
                  />
                )),
            }
          : {})}
      />
    </section>
  );
}
