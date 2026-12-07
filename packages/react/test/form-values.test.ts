import { MosaicError, MosaicValidationError } from "@mosaickit/client";
import {
  errorMessage,
  fieldErrors,
  formFields,
  initialValues,
  toPayload,
} from "../src/form-values.ts";
import { defaultLabels } from "../src/labels.ts";
import { field, posts } from "./fixtures.ts";

describe("form values", () => {
  it("picks writable fields for the context", () => {
    expect(formFields(posts.fields, "creation").map((item) => item.attribute)).toEqual([
      "title",
      "status",
      "views",
      "is_featured",
      "published_at",
      "author",
    ]);
  });

  it("starts new records with defaults and false booleans", () => {
    expect(initialValues(formFields(posts.fields, "creation"))).toEqual({
      status: "draft",
      is_featured: false,
    });
  });

  it("starts edits from the record, with keys of included relations", () => {
    const fields = [...formFields(posts.fields, "update"), field("password", "password")];

    expect(
      initialValues(fields, {
        id: 1,
        title: "Hello",
        author: { id: 7, name: "Ada" },
        password: "x",
      }),
    ).toEqual({ title: "Hello", author: 7 });
  });

  it("sends set values on create and only changed values on update", () => {
    const fields = [
      field("title", "text"),
      field("excerpt", "text", { nullable: true }),
      field("password", "password"),
      field("cover", "image", { nullable: true }),
      field("target", "morphTo", { nullable: true }),
    ];
    const values = {
      title: "",
      excerpt: "",
      password: "",
      cover: { path: "a.png", url: "/a.png" },
      target: { type: "posts", id: null },
    };

    expect(toPayload(fields, values)).toEqual({ title: "", excerpt: null, target: null });
    expect(toPayload(fields, { ...values, title: "New" }, new Set(["title"]))).toEqual({
      title: "New",
    });
  });

  it("maps validation errors to fields", () => {
    const error = new MosaicValidationError({}, "Invalid", {
      title: ["The title field is required."],
      "reactable.type": ["The type is invalid."],
      "fields.reason": ["The reason field is required."],
    });

    expect(fieldErrors(error)).toEqual({
      title: "The title field is required.",
      reactable: "The type is invalid.",
      fields: "The reason field is required.",
    });
    expect(fieldErrors(error, "fields.")).toEqual({ reason: "The reason field is required." });
    expect(fieldErrors(new Error("x"))).toEqual({});
  });

  it("describes errors for toasts", () => {
    expect(errorMessage(new MosaicValidationError({}, "Invalid", {}), defaultLabels)).toBe(
      defaultLabels.validationFailed,
    );
    expect(errorMessage(new MosaicError(403, {}), defaultLabels)).toBe(defaultLabels.forbidden);
    expect(errorMessage(new MosaicError(500, {}, "Server Error"), defaultLabels)).toBe(
      "Server Error",
    );
    expect(errorMessage("nope", defaultLabels)).toBe(defaultLabels.requestFailed);
  });
});
