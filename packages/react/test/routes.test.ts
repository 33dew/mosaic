import { createPaths, matchRoute } from "../src/routes.ts";

describe("matchRoute", () => {
  it.each([
    ["/admin", { name: "home" }],
    ["/admin/", { name: "home" }],
    ["/admin/posts?page=2", { name: "index", resource: "posts" }],
    ["/admin/posts/new", { name: "create", resource: "posts" }],
    ["/admin/posts/12", { name: "detail", resource: "posts", id: "12" }],
    ["/admin/posts/a%2Fb/edit", { name: "edit", resource: "posts", id: "a/b" }],
    ["/admin/posts/12/delete", { name: "notFound" }],
    ["/admin/posts/12/edit/more", { name: "notFound" }],
    ["/administrator", { name: "notFound" }],
    ["/elsewhere", { name: "notFound" }],
  ])("matches %s", (url, route) => {
    expect(matchRoute(url, "/admin")).toEqual(route);
  });

  it("works at the root and with a base path without a slash", () => {
    expect(matchRoute("/posts", "")).toEqual({ name: "index", resource: "posts" });
    expect(matchRoute("/panel/posts", "panel/")).toEqual({ name: "index", resource: "posts" });
  });
});

describe("createPaths", () => {
  it("builds encoded panel urls", () => {
    const paths = createPaths("/admin/");

    expect(paths.home()).toBe("/admin");
    expect(paths.index("order-items")).toBe("/admin/order-items");
    expect(paths.create("posts")).toBe("/admin/posts/new");
    expect(paths.detail("posts", "a/b")).toBe("/admin/posts/a%2Fb");
    expect(paths.edit("posts", 3)).toBe("/admin/posts/3/edit");
    expect(createPaths("").home()).toBe("/");
  });
  it("reserves the dash segment for panel pages", () => {
    expect(matchRoute("/admin/-/account", "/admin")).toEqual({ name: "account" });
    expect(matchRoute("/admin/-/other", "/admin")).toEqual({ name: "notFound" });
    expect(createPaths("/admin").account()).toBe("/admin/-/account");
  });
});
