import type { MosaicSchema, SearchResult } from "@mosaickit/client";
import { keepPreviousData } from "@tanstack/react-query";
import { Button, CommandPalette, type CommandPaletteItem, Kbd } from "@tesseraui/react";
import { type ReactElement, useEffect, useMemo, useState } from "react";
import { usePanel } from "./context.tsx";
import type { PanelPaths } from "./routes.ts";

const debounceMs = 250;
const noResults: SearchResult[] = [];

export interface SearchItem extends CommandPaletteItem {
  href: string;
}

export function searchItems(
  schema: MosaicSchema,
  paths: PanelPaths,
  search: string,
  results: readonly SearchResult[],
  resourcesGroup: string,
): SearchItem[] {
  const term = search.trim().toLocaleLowerCase();
  const labels = new Map(schema.resources.map((resource) => [resource.key, resource.label]));
  const navigation = schema.resources
    .filter((resource) => term === "" || resource.label.toLocaleLowerCase().includes(term))
    .map((resource) => ({
      id: `resource:${resource.key}`,
      label: resource.label,
      group: resourcesGroup,
      href: paths.index(resource.key),
    }));
  const records = results.map((result) => ({
    id: `record:${result.resource}:${String(result.id)}`,
    label: result.title,
    description: `#${String(result.id)}`,
    group: labels.get(result.resource) ?? result.resource,
    href: paths.detail(result.resource, result.id),
  }));
  return [...records, ...navigation];
}

function isApplePlatform(): boolean {
  const platform =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ??
    navigator.platform;
  return /mac|iphone|ipad|ipod/i.test(platform);
}

function useShortcutHint(): string {
  const [hint, setHint] = useState("Ctrl K");

  useEffect(() => {
    if (isApplePlatform()) {
      setHint("⌘K");
    }
  }, []);

  return hint;
}

function useDebounced(value: string, delay: number): string {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}

export function SearchPalette(): ReactElement {
  const { hooks, labels, navigate, paths, schema } = usePanel();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const shortcut = useShortcutHint();
  const term = useDebounced(search, debounceMs).trim();
  const searchable = schema.resources.some((resource) => resource.globally_searchable);
  const query = hooks.useSearch(term, {
    enabled: open && searchable && term !== "",
    placeholderData: keepPreviousData,
  });
  const results = term === "" ? noResults : (query.data ?? noResults);
  const items = useMemo(
    () =>
      searchItems(schema, paths, search, results, labels.resources).map(
        ({ href, ...item }): CommandPaletteItem => ({
          ...item,
          onSelect: ({ newTab }) => {
            if (newTab) {
              window.open(href, "_blank", "noopener");
            } else {
              navigate(href);
            }
          },
        }),
      ),
    [schema, paths, search, results, labels.resources, navigate],
  );

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="mosaic-search-trigger"
        onClick={() => setOpen(true)}
        endIcon={<Kbd size="sm">{shortcut}</Kbd>}
      >
        {labels.openSearch}
      </Button>
      <CommandPalette
        items={items}
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) {
            setSearch("");
          }
        }}
        search={search}
        onSearchChange={setSearch}
        filter={false}
        loading={query.isFetching}
        globalShortcuts={false}
        labels={{
          ...labels.tessera.commandPalette,
          title: labels.searchTitle,
          placeholder: labels.searchPlaceholder,
          loading: labels.searchLoading,
          noResults: labels.noSearchResults,
        }}
      />
    </>
  );
}
