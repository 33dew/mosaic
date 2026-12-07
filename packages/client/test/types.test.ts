import { describe, expectTypeOf, it } from "vitest";
import {
  createClient,
  type MetricTrendResult,
  type MetricValueResult,
  type MosaicFile,
  type MosaicMorphReference,
  type MosaicValidationError,
  type Page,
  type PivotChanges,
} from "../src/index.ts";
import type { Comment, MosaicResources, Post, PostCreate, User } from "./generated/blog.ts";

const client = createClient<MosaicResources>({
  baseUrl: "https://blog.test/api",
  fetch: () => new Promise<Response>(() => undefined),
});
const posts = client.resource("posts");

describe("generated types", () => {
  it("types records and inputs", () => {
    expectTypeOf<Post["status"]>().toEqualTypeOf<"draft" | "published">();
    expectTypeOf<Post["cover"]>().toEqualTypeOf<MosaicFile | null>();
    expectTypeOf<Comment["commentable"]>().toEqualTypeOf<MosaicMorphReference<
      "posts" | "comments"
    > | null>();
    expectTypeOf<PostCreate["author"]>().toEqualTypeOf<number>();
    expectTypeOf<PostCreate>().toHaveProperty("cover").toEqualTypeOf<Blob | null | undefined>();
    expectTypeOf<User>().not.toHaveProperty("password");
  });

  it("types metrics by their kind", () => {
    expectTypeOf(posts.metric("total-posts")).resolves.toEqualTypeOf<MetricValueResult>();
    expectTypeOf(posts.metric("posts-per-day")).resolves.toEqualTypeOf<MetricTrendResult>();
    // @ts-expect-error unknown metric
    void posts.metric("missing");
  });

  it("replaces included relations with records", () => {
    expectTypeOf(posts.list()).resolves.toEqualTypeOf<Page<Post>>();
    expectTypeOf(posts.get(1, { include: ["author", "editor"] })).resolves.toMatchTypeOf<{
      author: User;
      editor: User | null;
      title: string;
    }>();
    expectTypeOf(posts.get(1, { include: ["author"] }))
      .resolves.toHaveProperty("editor")
      .toEqualTypeOf<number | null>();
  });

  it("restricts query parameters to the declared ones", () => {
    posts.list({
      filter: { status: ["draft"], views: { gte: 10 }, trashed: "only" },
      sort: ["-views", "title"],
      include: ["author"],
      page: { size: 10, number: 2 },
    });
    // @ts-expect-error body is not filterable
    posts.list({ filter: { body: "x" } });
    // @ts-expect-error views has no like operator
    posts.list({ filter: { views: { like: "1" } } });
    // @ts-expect-error body is not sortable
    posts.list({ sort: "body" });
    // @ts-expect-error tags cannot be included
    posts.get(1, { include: ["tags"] });
    // @ts-expect-error users do not soft delete
    client.resource("users").list({ filter: { trashed: "with" } });
  });

  it("types relations, pivots and actions", () => {
    const tags = posts.relation("tags");
    expectTypeOf(tags.list(1))
      .resolves.toHaveProperty("data")
      .items.toHaveProperty("pivot")
      .toEqualTypeOf<{
        position: number | null;
        featured: boolean;
      }>();
    expectTypeOf(
      tags.attach(1, { ids: ["php"], pivot: { featured: true } }),
    ).resolves.toEqualTypeOf<PivotChanges<string>>();
    // @ts-expect-error tag keys are strings
    tags.detach(1, [1]);
    // @ts-expect-error the featured pivot field is required
    tags.attach(1, { ids: ["php"], pivot: { position: 1 } });

    posts.action("feature-post").runOn(1, { fields: { note: "Editors pick" } });
    // @ts-expect-error note is required
    posts.action("feature-post").runOn(1, { fields: { boost: 1 } });
    // @ts-expect-error unknown action
    posts.action("delete-everything");
  });

  it("types validation errors per field", () => {
    expectTypeOf<MosaicValidationError<PostCreate>["errors"]["title"]>().toEqualTypeOf<
      string[] | undefined
    >();
  });
});
