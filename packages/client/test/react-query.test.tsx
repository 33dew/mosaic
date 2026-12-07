// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { createClient } from "../src/index.ts";
import { createMosaicHooks, mosaicKeys } from "../src/react-query.ts";
import type { MosaicResources } from "./generated/blog.ts";

function setup(handler: (url: string, init: RequestInit) => unknown) {
  const fetch = vi.fn<typeof globalThis.fetch>(async (input, init = {}) => {
    const body = handler(String(input), init);
    return body === null
      ? new Response(null, { status: 204 })
      : new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
  });
  const hooks = createMosaicHooks(
    createClient<MosaicResources>({ baseUrl: "https://blog.test/api", fetch }),
  );
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { fetch, hooks, queryClient, wrapper };
}

const page = (ids: number[]) => ({
  data: ids.map((id) => ({ id, title: `Post ${id}` })),
  meta: { current_page: 1, per_page: 25, total: ids.length, last_page: 1, from: 1, to: ids.length },
  links: { first: "", prev: null, next: null, last: "" },
});

describe("createMosaicHooks", () => {
  it("builds hierarchical query keys", () => {
    expect(mosaicKeys.list("posts", { sort: "title" })).toEqual([
      "mosaic",
      "posts",
      "list",
      { sort: "title" },
    ]);
    expect(mosaicKeys.record("posts", 1)).toEqual(["mosaic", "posts", "record", "1", {}]);
    expect(mosaicKeys.relation("posts", 1, "tags")).toEqual([
      "mosaic",
      "posts",
      "relation",
      "1",
      "tags",
      {},
    ]);
    expect(mosaicKeys.list("posts").slice(0, 2)).toEqual(mosaicKeys.resource("posts"));
  });

  it("loads lists and records", async () => {
    const { hooks, wrapper } = setup((url) =>
      url.includes("/posts/1") ? { data: { id: 1 } } : page([1, 2]),
    );

    const list = renderHook(() => hooks.useList("posts", { sort: "-views" }), { wrapper });
    const record = renderHook(() => hooks.useRecord("posts", 1), { wrapper });

    await waitFor(() => expect(list.result.current.data?.data).toHaveLength(2));
    await waitFor(() => expect(record.result.current.data).toEqual({ id: 1 }));
  });

  it("does not fetch a record without an id", () => {
    const { hooks, fetch, wrapper } = setup(() => ({ data: {} }));

    const { result } = renderHook(() => hooks.useRecord("posts", null), { wrapper });

    expect(result.current.fetchStatus).toBe("idle");
    expect(fetch).not.toHaveBeenCalled();
  });

  it("pages through cursor lists", async () => {
    const { hooks, fetch, wrapper } = setup((url) => ({
      data: [{ id: url.includes("[cursor]=abc") ? 2 : 1 }],
      meta: {
        per_page: 1,
        next_cursor: url.includes("[cursor]=abc") ? null : "abc",
        prev_cursor: null,
      },
      links: { prev: null, next: null },
    }));

    const { result } = renderHook(() => hooks.useCursorList("posts", { page: { size: 1 } }), {
      wrapper,
    });

    await waitFor(() => expect(result.current.hasNextPage).toBe(true));
    await act(() => result.current.fetchNextPage());
    await waitFor(() =>
      expect(
        result.current.data?.pages.flatMap((item) => item.data.map((post) => post.id)),
      ).toEqual([1, 2]),
    );
    expect(result.current.hasNextPage).toBe(false);
    expect(String(fetch.mock.calls[0]?.[0])).toContain("page[size]=1&page[cursor]=");
  });

  it("invalidates the resource after mutations", async () => {
    let ids = [1];
    const { hooks, wrapper } = setup((_url, init) => {
      if (init.method === "POST") {
        ids = [...ids, 2];
        return { data: { id: 2 } };
      }
      return page(ids);
    });

    const list = renderHook(() => hooks.useList("posts"), { wrapper });
    const create = renderHook(() => hooks.useCreate("posts"), { wrapper });

    await waitFor(() => expect(list.result.current.data?.data).toHaveLength(1));
    await act(() => create.result.current.mutateAsync({ title: "New", author: 1 }));
    await waitFor(() => expect(list.result.current.data?.data).toHaveLength(2));
  });

  it("runs single and bulk actions", async () => {
    const urls: string[] = [];
    const { hooks, wrapper } = setup((url) => {
      urls.push(url);
      return { data: { type: "message", message: "Done." } };
    });

    const { result } = renderHook(() => hooks.useAction("posts", "publish-posts"), { wrapper });

    await act(() => result.current.mutateAsync({ ids: [1, 2] }));
    await act(() => result.current.mutateAsync({ id: 3 }));

    expect(urls).toEqual([
      "https://blog.test/api/posts/actions/publish-posts",
      "https://blog.test/api/posts/3/actions/publish-posts",
    ]);
  });

  it("updates, deletes and changes relations", async () => {
    const calls: string[] = [];
    const { hooks, wrapper } = setup((url, init) => {
      calls.push(`${init.method} ${url}`);
      if (init.method === "DELETE" && !url.includes("tags")) {
        return null;
      }
      return {
        data: url.includes("tags") ? { attached: [], detached: [], updated: [] } : { id: 1 },
      };
    });

    const update = renderHook(() => hooks.useUpdate("posts"), { wrapper });
    const remove = renderHook(() => hooks.useDelete("posts"), { wrapper });
    const restore = renderHook(() => hooks.useRestore("posts"), { wrapper });
    const force = renderHook(() => hooks.useForceDelete("posts"), { wrapper });
    const attach = renderHook(() => hooks.useAttach("posts", "tags"), { wrapper });
    const detach = renderHook(() => hooks.useDetach("posts", "tags"), { wrapper });
    const sync = renderHook(() => hooks.useSync("posts", "tags"), { wrapper });

    await act(() => update.result.current.mutateAsync({ id: 1, data: { title: "x" } }));
    await act(() => remove.result.current.mutateAsync(1));
    await act(() => restore.result.current.mutateAsync(1));
    await act(() => force.result.current.mutateAsync(1));
    await act(() =>
      attach.result.current.mutateAsync({ id: 1, ids: ["php"], pivot: { featured: true } }),
    );
    await act(() => detach.result.current.mutateAsync({ id: 1, ids: ["php"] }));
    await act(() => sync.result.current.mutateAsync({ id: 1, ids: [] }));

    expect(calls).toEqual([
      "PATCH https://blog.test/api/posts/1",
      "DELETE https://blog.test/api/posts/1",
      "POST https://blog.test/api/posts/1/restore",
      "DELETE https://blog.test/api/posts/1/force",
      "POST https://blog.test/api/posts/1/tags",
      "DELETE https://blog.test/api/posts/1/tags",
      "PUT https://blog.test/api/posts/1/tags",
    ]);
  });

  it("loads metrics and skips empty searches", async () => {
    const { hooks, fetch, wrapper } = setup((url) =>
      url.includes("/metrics/")
        ? { data: { type: "value", range: null, value: 12, previous: null } }
        : { data: [{ resource: "posts", id: 1, title: "Hello" }] },
    );

    const metric = renderHook(() => hooks.useMetric("posts", "total-posts"), { wrapper });
    const empty = renderHook(() => hooks.useSearch("  "), { wrapper });
    const search = renderHook(() => hooks.useSearch(" hello "), { wrapper });

    await waitFor(() => expect(metric.result.current.data?.value).toBe(12));
    await waitFor(() => expect(search.result.current.data?.[0]?.title).toBe("Hello"));
    expect(empty.result.current.fetchStatus).toBe("idle");
    expect(fetch.mock.calls.map(([url]) => String(url))).toEqual([
      "https://blog.test/api/posts/metrics/total-posts",
      "https://blog.test/api/mosaic/search?search=hello",
    ]);
  });

  it("loads related records", async () => {
    const { hooks, fetch, wrapper } = setup(() => ({
      ...page([]),
      data: [{ id: "php", name: "PHP", pivot: { position: 1, featured: true } }],
    }));

    const { result } = renderHook(() => hooks.useRelationList("posts", 1, "tags"), { wrapper });

    await waitFor(() => expect(result.current.data?.data[0]?.pivot.featured).toBe(true));
    expect(String(fetch.mock.calls[0]?.[0])).toBe("https://blog.test/api/posts/1/tags");
  });
});
