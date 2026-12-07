import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { run } from "../src/command.ts";
import { generateTypes } from "../src/index.ts";
import { blogSchema } from "./fixtures/schema.ts";

describe("mosaic generate", () => {
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), "mosaic-cli-"));
    vi.spyOn(process.stdout, "write").mockReturnValue(true);
    vi.spyOn(process.stderr, "write").mockReturnValue(true);
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await rm(directory, { recursive: true, force: true });
  });

  it("generates types from a schema file", async () => {
    const input = join(directory, "schema.json");
    const output = join(directory, "nested", "mosaic.ts");
    await writeFile(input, JSON.stringify(blogSchema));

    await expect(run(["generate", "--input", input, "--output", output])).resolves.toBe(0);
    await expect(readFile(output, "utf8")).resolves.toBe(generateTypes(blogSchema));
  });

  it("accepts a schema wrapped in the data envelope from a url", async () => {
    const output = join(directory, "mosaic.ts");
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ data: blogSchema })));

    await run([
      "generate",
      "-i",
      "https://blog.test/api/mosaic/schema",
      "-o",
      output,
      "--token",
      "secret",
      "--import-from",
      "./client",
    ]);

    expect(fetch).toHaveBeenCalledWith("https://blog.test/api/mosaic/schema", {
      headers: { Accept: "application/json", Authorization: "Bearer secret" },
    });
    await expect(readFile(output, "utf8")).resolves.toContain('from "./client"');
  });

  it("rejects invalid input and prints usage", async () => {
    const input = join(directory, "schema.json");
    await writeFile(input, JSON.stringify({ nope: true }));

    await expect(
      run(["generate", "--input", input, "--output", join(directory, "x.ts")]),
    ).rejects.toThrow("The input is not a Mosaic schema.");
    await expect(run(["generate"])).resolves.toBe(1);
    await expect(run(["--help"])).resolves.toBe(0);
  });
});
