import { describe, expect, it, vi } from "vitest";
import {
  createClient,
  isValidationError,
  MosaicError,
  MosaicQueryError,
  MosaicValidationError,
} from "../src/index.ts";
import type { MosaicResources, PostCreate } from "./generated/blog.ts";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function setup(body: unknown = { data: {} }, status = 200) {
  const fetch = vi.fn<typeof globalThis.fetch>(async () =>
    status === 204 ? new Response(null, { status }) : jsonResponse(body, status),
  );
  const client = createClient<MosaicResources>({ baseUrl: "https://blog.test/api/", fetch });
  const call = (index = 0): { url: string; init: RequestInit } => {
    const [url, init] = fetch.mock.calls[index] ?? [];
    return { url: String(url), init: init ?? {} };
  };
  return { client, fetch, call };
}

describe("createClient", () => {
  it("fetches the schema and unwraps the data envelope", async () => {
    const { client, call } = setup({ data: { resources: [] } });

    await expect(client.schema()).resolves.toEqual({ resources: [] });
    expect(call().url).toBe("https://blog.test/api/mosaic/schema");
    expect(call().init).toMatchObject({ method: "GET", headers: { Accept: "application/json" } });
  });

  it("sends static or computed headers and credentials", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () =>
      jsonResponse({ data: { status: "ok" } }),
    );
    let token = "first";
    const client = createClient({
      baseUrl: "https://blog.test/api",
      fetch,
      headers: () => ({ Authorization: `Bearer ${token}` }),
      credentials: "include",
    });

    await client.health();
    token = "second";
    await client.health();

    expect(fetch.mock.calls[0]?.[1]).toMatchObject({
      headers: { Authorization: "Bearer first" },
      credentials: "include",
    });
    expect(fetch.mock.calls[1]?.[1]).toMatchObject({ headers: { Authorization: "Bearer second" } });
  });

  it("sends the locale as Accept-Language", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () =>
      jsonResponse({ data: { status: "ok" } }),
    );
    let locale = "pl-PL";
    const client = createClient({ baseUrl: "/api", fetch, locale: () => locale });

    await client.health();
    locale = "";
    await client.health();

    expect(fetch.mock.calls[0]?.[1]).toMatchObject({ headers: { "Accept-Language": "pl-PL" } });
    expect(fetch.mock.calls[1]?.[1]?.headers).not.toHaveProperty("Accept-Language");
  });

  it("lists records with serialized query parameters and keeps meta and links", async () => {
    const page = { data: [{ id: 1 }], meta: { current_page: 1 }, links: { next: null } };
    const { client, call } = setup(page);

    await expect(
      client.resource("posts").list({
        filter: { status: ["draft", "published"], views: { gte: 10 }, trashed: "with" },
        sort: ["-views", "title"],
        include: ["author"],
        fields: { posts: ["title", "views"], users: ["name"] },
        search: "laravel 100%",
        abilities: true,
        page: { size: 10, number: 2 },
      }),
    ).resolves.toEqual(page);

    expect(decodeURIComponent(call().url)).toBe(
      "https://blog.test/api/posts?filter[status]=draft,published&filter[views][gte]=10&filter[trashed]=with&sort=-views,title&include=author&fields[posts]=title,views&fields[users]=name&search=laravel+100%&abilities=1&page[size]=10&page[number]=2",
    );
  });

  it("starts cursor pagination with an empty cursor", async () => {
    const { client, call } = setup({ data: [], meta: {}, links: {} });

    await client.resource("posts").cursor({ page: { size: 5 } });

    expect(call().url).toBe("https://blog.test/api/posts?page[size]=5&page[cursor]=");
  });

  it("creates, updates, deletes, restores and force deletes records", async () => {
    const { client, fetch, call } = setup({ data: { id: 1 } });
    const posts = client.resource("posts");

    await posts.create({ title: "Hello", author: 1 }, { include: ["author"] });
    await posts.update(1, { title: "Changed" });
    await posts.restore(1);

    expect(call(0)).toMatchObject({
      url: "https://blog.test/api/posts?include=author",
      init: {
        method: "POST",
        body: '{"title":"Hello","author":1}',
        headers: { "Content-Type": "application/json" },
      },
    });
    expect(call(1)).toMatchObject({
      url: "https://blog.test/api/posts/1",
      init: { method: "PATCH" },
    });
    expect(call(2)).toMatchObject({
      url: "https://blog.test/api/posts/1/restore",
      init: { method: "POST" },
    });

    fetch.mockImplementation(async () => new Response(null, { status: 204 }));

    await expect(posts.delete(1)).resolves.toBeUndefined();
    await expect(posts.forceDelete(1)).resolves.toBeUndefined();
    expect(call(3)).toMatchObject({
      url: "https://blog.test/api/posts/1",
      init: { method: "DELETE" },
    });
    expect(call(4)).toMatchObject({
      url: "https://blog.test/api/posts/1/force",
      init: { method: "DELETE" },
    });
  });

  it("switches to multipart with method spoofing when a file is uploaded", async () => {
    const { client, call } = setup({ data: { id: 1 } });
    const cover = new Blob(["image"], { type: "image/png" });

    await client.resource("posts").update(1, { cover, title: "With cover", editor: null });

    const { init } = call();
    expect(init.method).toBe("POST");
    expect(init.headers).not.toHaveProperty("Content-Type");
    const form = init.body as FormData;
    expect(form.get("_method")).toBe("PATCH");
    expect(form.get("title")).toBe("With cover");
    expect(form.get("editor")).toBe("");
    expect(form.get("cover")).toBeInstanceOf(Blob);
  });

  it("serializes nested values in multipart bodies", async () => {
    const { client, call } = setup({ data: { id: 1 } });

    await client.resource("comments").create({
      body: "Nice",
      commentable: { type: "posts", id: 3 },
      ...({ attachment: new Blob(["x"]), flags: [true, false] } as object),
    } as never);

    const form = call().init.body as FormData;
    expect(form.get("commentable[type]")).toBe("posts");
    expect(form.get("commentable[id]")).toBe("3");
    expect(form.get("flags[0]")).toBe("1");
    expect(form.get("flags[1]")).toBe("0");
    expect(form.has("_method")).toBe(false);
  });

  it("calls relation endpoints", async () => {
    const { client, call } = setup({ data: { attached: ["php"], detached: [], updated: [] } });
    const tags = client.resource("posts").relation("tags");

    await expect(tags.attach(1, { ids: ["php"], pivot: { featured: true } })).resolves.toEqual({
      attached: ["php"],
      detached: [],
      updated: [],
    });
    await tags.detach(1, ["php"]);
    await tags.sync(1, { ids: [] });

    expect(call(0)).toMatchObject({
      url: "https://blog.test/api/posts/1/tags",
      init: { method: "POST", body: '{"ids":["php"],"pivot":{"featured":true}}' },
    });
    expect(call(1)).toMatchObject({ init: { method: "DELETE", body: '{"ids":["php"]}' } });
    expect(call(2)).toMatchObject({ init: { method: "PUT", body: '{"ids":[]}' } });
  });

  it("lists related records", async () => {
    const { client, call } = setup({ data: [], meta: {}, links: {} });

    await client.resource("posts").relation("tags").list(1, { sort: "-id" });

    expect(call().url).toBe("https://blog.test/api/posts/1/tags?sort=-id");
  });

  it("runs bulk and single actions", async () => {
    const { client, call } = setup({ data: { type: "message", message: "Done." } });

    await expect(
      client
        .resource("posts")
        .action("publish-posts")
        .run({ ids: [1, 2] }),
    ).resolves.toEqual({
      type: "message",
      message: "Done.",
    });
    await client
      .resource("posts")
      .action("feature-post")
      .runOn(1, { fields: { note: "Pick" } });

    expect(call(0)).toMatchObject({
      url: "https://blog.test/api/posts/actions/publish-posts",
      init: { method: "POST", body: '{"ids":[1,2]}' },
    });
    expect(call(1)).toMatchObject({
      url: "https://blog.test/api/posts/1/actions/feature-post",
      init: { body: '{"fields":{"note":"Pick"}}' },
    });
  });

  it("builds export urls", () => {
    const { client } = setup();

    expect(
      client.resource("posts").exportUrl({ filter: { status: "draft" }, sort: "-views" }),
    ).toBe("https://blog.test/api/posts/export.csv?filter[status]=draft&sort=-views");
  });

  it("encodes path segments", async () => {
    const { client, call } = setup({ data: { id: "a/b" } });

    await client.resource("tags").get("a/b");

    expect(call().url).toBe("https://blog.test/api/tags/a%2Fb");
  });

  it("throws typed validation errors", async () => {
    const { client } = setup(
      {
        message: "The title field is required.",
        errors: { title: ["The title field is required."] },
      },
      422,
    );

    const error = await client
      .resource("posts")
      .create({ title: "", author: 1 })
      .catch((reason: unknown) => reason);

    expect(error).toBeInstanceOf(MosaicValidationError);
    expect(isValidationError<PostCreate>(error) && error.first("title")).toBe(
      "The title field is required.",
    );
    expect(error).toMatchObject({ status: 422, message: "The title field is required." });
  });

  it("fetches metrics with a range", async () => {
    const result = {
      type: "trend",
      range: 30,
      value: 4,
      series: [{ date: "2026-12-07", value: 4 }],
    };
    const { client, call } = setup({ data: result });

    await expect(client.resource("posts").metric("posts-per-day", { range: 30 })).resolves.toEqual(
      result,
    );
    expect(call().url).toBe("https://blog.test/api/posts/metrics/posts-per-day?range=30");
  });

  it("searches every resource", async () => {
    const { client, call } = setup({ data: [{ resource: "posts", id: 1, title: "Hello" }] });

    await expect(client.search("hel lo")).resolves.toEqual([
      { resource: "posts", id: 1, title: "Hello" },
    ]);
    expect(call().url).toBe("https://blog.test/api/mosaic/search?search=hel+lo");
  });

  it("throws query errors for invalid parameters", async () => {
    const { client } = setup(
      { message: "The query parameters are invalid.", errors: { sort: ["Nope."] } },
      400,
    );

    await expect(client.resource("posts").list()).rejects.toBeInstanceOf(MosaicQueryError);
  });

  it("throws MosaicError with the server message", async () => {
    const { client } = setup({ message: "This action is unauthorized." }, 403);

    await expect(client.resource("posts").get(1)).rejects.toMatchObject({
      name: "MosaicError",
      status: 403,
      message: "This action is unauthorized.",
    });
  });

  it("throws MosaicError when a successful response is not a data envelope", async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(async () => new Response("<html></html>"));
    const client = createClient({ baseUrl: "https://blog.test/api", fetch });

    await expect(client.health()).rejects.toBeInstanceOf(MosaicError);
  });
});
