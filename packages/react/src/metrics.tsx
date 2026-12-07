import type {
  MetricPartitionItem,
  MetricResult,
  MosaicMetricSchema,
  MosaicResourceSchema,
} from "@mosaickit/client";
import { keepPreviousData } from "@tanstack/react-query";
import { Button, Card, Heading, Select, Sparkline, Stat, type StatTrend } from "@tesseraui/react";
import { type ReactElement, type ReactNode, useId, useState } from "react";
import { usePanel } from "./context.tsx";
import type { PanelLabels } from "./labels.ts";

export interface PanelMetric {
  resource: MosaicResourceSchema;
  metric: MosaicMetricSchema;
}

function numberFormat(format: string | null, locale?: string): Intl.NumberFormat {
  const [style, currency] = (format ?? "number").split(":", 2);
  const fallback = { maximumFractionDigits: style === "integer" ? 0 : 2 };
  try {
    if (style === "currency" && currency !== undefined) {
      return new Intl.NumberFormat(locale, { style: "currency", currency });
    }
    if (style === "percent") {
      return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 1 });
    }
  } catch {
    return new Intl.NumberFormat(locale, fallback);
  }
  return new Intl.NumberFormat(locale, fallback);
}

export function formatMetric(value: number, metric: MosaicMetricSchema, locale?: string): string {
  const formatted = numberFormat(metric.format, locale).format(value);
  return `${metric.prefix ?? ""}${formatted}${metric.suffix ?? ""}`;
}

export function metricTrend(
  value: number,
  previous: number | null,
  labels: PanelLabels,
  locale?: string,
): StatTrend | undefined {
  if (previous === null || previous === 0) {
    return undefined;
  }
  const change = (value - previous) / Math.abs(previous);
  const formatted = new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
    signDisplay: "exceptZero",
  }).format(change);
  return {
    direction: change > 0 ? "up" : change < 0 ? "down" : "flat",
    value: formatted,
    note: labels.previousPeriod,
  };
}

export function MetricCard({ resource, metric }: PanelMetric): ReactElement {
  const { hooks, labels, locale } = usePanel();
  const [range, setRange] = useState(metric.default_range);
  const query = hooks.useMetric(resource.key, metric.key, range === null ? {} : { range }, {
    placeholderData: keepPreviousData,
  });
  const result = query.data as MetricResult | undefined;
  const period =
    metric.ranges.length > 1 ? (
      <span className="mosaic-metric-range" data-density="compact">
        <Select
          aria-label={`${labels.metricRange}: ${metric.name}`}
          options={metric.ranges.map((days) => ({
            value: String(days),
            label: labels.lastDays(days),
          }))}
          value={String(range)}
          onValueChange={(value: string | null) => setRange(value === null ? null : Number(value))}
        />
      </span>
    ) : range === null ? undefined : (
      labels.lastDays(range)
    );
  const error = query.isError ? (
    <Button size="sm" variant="secondary" onClick={() => void query.refetch()}>
      {labels.retry}
    </Button>
  ) : undefined;
  const loading = result === undefined && !query.isError;
  const common = {
    className: "mosaic-metric",
    label: metric.name,
    labels: labels.tessera.stat,
    period,
    loading,
    error,
    "data-metric": `${resource.key}.${metric.key}`,
  };

  if (result?.type === "partition") {
    return (
      <Card className="mosaic-metric mosaic-metric-partition" data-metric={common["data-metric"]}>
        <MetricHeader title={metric.name}>{period}</MetricHeader>
        <PartitionList items={result.items} metric={metric} labels={labels} locale={locale} />
      </Card>
    );
  }
  if (result?.type === "trend") {
    const first = result.series.at(0);
    const last = result.series.at(-1);
    return (
      <Stat
        {...common}
        value={formatMetric(result.value, metric, locale)}
        chart={
          <Sparkline
            data={result.series.map((point) => point.value)}
            label={`${metric.name}: ${result.series.map((point) => point.value).join(", ")}`}
            area
          />
        }
        {...(first === undefined || last === undefined ? {} : { range: [first.date, last.date] })}
      />
    );
  }
  if (result?.type === "value") {
    const trend = metricTrend(result.value, result.previous, labels, locale);
    return (
      <Stat
        {...common}
        value={formatMetric(result.value, metric, locale)}
        {...(trend === undefined ? {} : { trend })}
      />
    );
  }
  return <Stat {...common} />;
}

function MetricHeader({ title, children }: { title: string; children?: ReactNode }): ReactElement {
  return (
    <div className="mosaic-metric-header">
      <span className="mosaic-metric-title">{title}</span>
      {children}
    </div>
  );
}

function PartitionList({
  items,
  metric,
  labels,
  locale,
}: {
  items: MetricPartitionItem[];
  metric: MosaicMetricSchema;
  labels: PanelLabels;
  locale: string | undefined;
}): ReactElement {
  const total = items.reduce((sum, item) => sum + Math.max(item.value, 0), 0);

  if (items.length === 0) {
    return <p className="mosaic-metric-empty">{labels.noData}</p>;
  }

  return (
    <ul className="mosaic-partition">
      {items.map((item) => (
        <li key={String(item.key)} className="mosaic-partition-item">
          <span className="mosaic-partition-label">{item.label}</span>
          <span className="mosaic-partition-value">{formatMetric(item.value, metric, locale)}</span>
          <span className="mosaic-partition-bar" aria-hidden="true">
            <span
              style={{
                inlineSize: `${total === 0 ? 0 : (Math.max(item.value, 0) / total) * 100}%`,
              }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

export function MetricGrid({
  metrics,
  title,
}: {
  metrics: PanelMetric[];
  title?: string;
}): ReactElement | null {
  const id = useId();
  const { labels } = usePanel();

  if (metrics.length === 0) {
    return null;
  }

  return (
    <section className="mosaic-metrics" aria-labelledby={id}>
      <Heading level={2} size="lg" id={id}>
        {title ?? labels.metrics}
      </Heading>
      <ul className="mosaic-metric-grid">
        {metrics.map(({ resource, metric }) => (
          <li key={`${resource.key}.${metric.key}`}>
            <MetricCard resource={resource} metric={metric} />
          </li>
        ))}
      </ul>
    </section>
  );
}
