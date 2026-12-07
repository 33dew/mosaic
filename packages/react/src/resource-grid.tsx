import type { MosaicFieldSchema, MosaicResourceSchema, Page } from "@mosaickit/client";
import {
  DataGrid,
  type DataGridBulkContext,
  type DataGridColumn,
  emptySelection,
  Link,
  type RowSelection,
} from "@tesseraui/react";
import { type ReactElement, type ReactNode, useMemo, useState } from "react";
import { usePanel } from "./context.tsx";
import { FieldValue, isRecord } from "./field-value.tsx";
import { errorMessage } from "./form-values.ts";
import type { PanelLabels } from "./labels.ts";
import { PanelLink } from "./link.tsx";
import {
  gridColumnType,
  isFilterable,
  type ListState,
  type PanelRecord,
  recordTitle,
} from "./list-query.ts";
import type { PanelPaths } from "./routes.ts";

function accessorValue(
  field: MosaicFieldSchema,
  row: PanelRecord,
  related: MosaicResourceSchema | undefined,
): unknown {
  const value = row[field.attribute];
  if (field.type === "datetime" && typeof value === "string") {
    return new Date(value);
  }
  if (field.type === "belongsTo" && isRecord(value)) {
    return recordTitle(related, value);
  }
  return value;
}

export interface ColumnOptions {
  paths: PanelPaths;
  labels: PanelLabels;
  lookup: (key: string) => MosaicResourceSchema | undefined;
  extraFields?: MosaicFieldSchema[];
}

export function buildColumns(
  resource: MosaicResourceSchema,
  fields: MosaicFieldSchema[],
  { paths, labels, lookup, extraFields = [] }: ColumnOptions,
): DataGridColumn<PanelRecord>[] {
  const columns: DataGridColumn<PanelRecord>[] = fields.map((field) => {
    const related = field.resource === undefined ? undefined : lookup(field.resource);
    const isTitle = field.attribute === resource.title;
    const options =
      field.type === "boolean"
        ? [
            { value: true, label: labels.yes },
            { value: false, label: labels.no },
          ]
        : field.options?.map((option) => ({ value: option.value, label: option.label }));

    return {
      id: field.attribute,
      header: field.label,
      type: gridColumnType(field),
      accessor: (row) => accessorValue(field, row, related),
      sortable: field.sortable,
      filterable: isFilterable(field),
      searchable: false,
      groupable: false,
      rowHeader: isTitle,
      ...(options === undefined ? {} : { options }),
      ...(field.type === "id" ? { width: 88 } : {}),
      cell: ({ row }) =>
        isTitle ? (
          <Link asChild variant="standalone">
            <PanelLink href={paths.detail(resource.key, row.id)}>
              {recordTitle(resource, row)}
            </PanelLink>
          </Link>
        ) : (
          <FieldValue field={field} value={row[field.attribute]} />
        ),
    };
  });

  for (const field of extraFields) {
    columns.push({
      id: `pivot.${field.attribute}`,
      header: field.label,
      type: gridColumnType(field),
      accessor: (row) => (isRecordLike(row.pivot) ? row.pivot[field.attribute] : undefined),
      sortable: false,
      filterable: false,
      groupable: false,
      cell: ({ value }) => <FieldValue field={field} value={value} />,
    });
  }

  if (!columns.some((column) => column.rowHeader === true)) {
    columns.push({
      id: "_open",
      header: labels.actions,
      sortable: false,
      filterable: false,
      groupable: false,
      hideable: false,
      width: 96,
      cell: ({ row }) => (
        <Link asChild variant="standalone">
          <PanelLink href={paths.detail(resource.key, row.id)}>
            {recordTitle(resource, row)}
          </PanelLink>
        </Link>
      ),
    });
  }

  columns.push({
    id: "_edit",
    header: labels.edit,
    sortable: false,
    filterable: false,
    groupable: false,
    hideable: false,
    resizable: false,
    width: 96,
    cell: ({ row }) =>
      row._abilities?.update === true ? (
        <Link asChild variant="standalone">
          <PanelLink
            href={paths.edit(resource.key, row.id)}
            aria-label={`${labels.edit} ${recordTitle(resource, row)}`}
          >
            {labels.edit}
          </PanelLink>
        </Link>
      ) : null,
  });

  return columns;
}

export function pageSizes(perPage: number): number[] {
  return [...new Set([10, 25, 50, 100, perPage])].sort((a, b) => a - b);
}

function isRecordLike(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export interface ResourceGridProps {
  resource: MosaicResourceSchema;
  fields: MosaicFieldSchema[];
  extraFields?: MosaicFieldSchema[];
  state: ListState;
  onStateChange: (state: ListState) => void;
  page: Page<PanelRecord> | undefined;
  loading: boolean;
  error: unknown;
  onRetry: () => void;
  label: string;
  toolbar?: ReactNode;
  bulkActions?: (context: DataGridBulkContext) => ReactNode;
  height?: number | string;
}

export function ResourceGrid({
  resource,
  fields,
  extraFields,
  state,
  onStateChange,
  page,
  loading,
  error,
  onRetry,
  label,
  toolbar,
  bulkActions,
  height = 560,
}: ResourceGridProps): ReactElement {
  const { labels, locale, paths, resource: lookup } = usePanel();
  const [selection, setSelection] = useState<RowSelection>(emptySelection);
  const columns = useMemo(
    () =>
      buildColumns(resource, fields, {
        paths,
        labels,
        lookup,
        ...(extraFields === undefined ? {} : { extraFields }),
      }),
    [resource, fields, extraFields, paths, labels, lookup],
  );
  const change = (patch: Partial<ListState>, resetPage = true): void => {
    setSelection(emptySelection);
    onStateChange({
      ...state,
      ...patch,
      ...(resetPage ? { pagination: { ...state.pagination, pageIndex: 0 } } : {}),
    });
  };

  return (
    <DataGrid<PanelRecord>
      aria-label={label}
      labels={labels.tessera.dataGrid}
      locale={locale}
      columns={columns}
      rows={page?.data ?? []}
      getRowId={(row) => String(row.id)}
      getRowLabel={(row) => recordTitle(resource, row)}
      paginated
      manualSorting
      manualFiltering
      manualPagination
      rowCount={page?.meta.total ?? 0}
      sort={state.sort}
      onSortChange={(sort) => change({ sort })}
      searchable={resource.searchable}
      globalFilter={state.search}
      onGlobalFilterChange={(search) => change({ search })}
      columnFilters={state.filters}
      onColumnFiltersChange={(filters) => change({ filters })}
      pagination={state.pagination}
      onPaginationChange={(pagination) => change({ pagination }, false)}
      pageSizeOptions={pageSizes(resource.per_page)}
      columnVisibility={state.columnVisibility}
      onColumnVisibilityChange={(columnVisibility) => onStateChange({ ...state, columnVisibility })}
      columnsMenu
      reorderableColumns={false}
      selectable={bulkActions !== undefined}
      rowSelection={selection}
      onRowSelectionChange={setSelection}
      {...(bulkActions === undefined ? {} : { bulkActions })}
      selectionSummary={({ allSelected }) => (allSelected ? labels.selectedOnPage : null)}
      toolbar={toolbar}
      loading={loading}
      error={error === null || error === undefined ? undefined : errorMessage(error, labels)}
      onRetry={onRetry}
      height={height}
    />
  );
}
