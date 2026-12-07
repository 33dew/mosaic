import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { generateTypes, type MosaicSchema } from "@mosaickit/client";
import { Validator } from "@seriousme/openapi-schema-validator";
import { Ajv2020 } from "ajv/dist/2020.js";

interface RecordedResponse {
  resource: string;
  include: string[];
  kind: "list" | "cursor" | "record" | "relation" | "action" | "metric" | "search";
  relation?: string;
  metric?: string;
  path: string;
  method: string;
  body: unknown;
}

const demo = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const output = join(demo, "contract", ".output");
const root = resolve(demo, "..", "..");

function step(message: string): void {
  process.stdout.write(`contract: ${message}\n`);
}

function run(command: string, args: string[], env: Record<string, string> = {}): void {
  execFileSync(command, args, {
    cwd: demo,
    stdio: ["ignore", "ignore", "inherit"],
    env: { ...process.env, ...env },
  });
}

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(join(output, file), "utf8"));
}

function pointer(...segments: string[]): string {
  return segments.map((segment) => segment.replaceAll("~", "~0").replaceAll("/", "~1")).join("/");
}

function quote(values: string[]): string {
  return values.length === 0 ? "never" : values.map((value) => JSON.stringify(value)).join(" | ");
}

function expectedType(response: RecordedResponse): string {
  const resource = `R[${JSON.stringify(response.resource)}]`;
  const record = `WithIncludes<R, ${resource}, ${quote(response.include)}>`;
  switch (response.kind) {
    case "list":
      return `Page<${record}>`;
    case "cursor":
      return `CursorPage<${resource}["record"]>`;
    case "record":
      return `{ data: ${record} }`;
    case "relation":
      return `Page<RelationItem<R, ${resource}["relations"][${JSON.stringify(response.relation)}], never>>`;
    case "action":
      return "{ data: ActionResult }";
    case "metric":
      return `{ data: MetricResult<${resource}["metrics"][${JSON.stringify(response.metric)}]> }`;
    case "search":
      return "{ data: SearchResult[] }";
  }
}

rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });

step("exporting the schema and the OpenAPI document");
run("php", ["artisan", "mosaic:schema", `--output=${join(output, "schema.json")}`]);
run("php", [
  "artisan",
  "mosaic:openapi",
  `--output=${join(output, "openapi.json")}`,
  "--server=http://localhost/api",
]);

step("validating the OpenAPI document");
const openapi = readJson("openapi.json") as Record<string, unknown>;
const validation = await new Validator().validate(openapi);
if (!validation.valid) {
  throw new Error(
    `The OpenAPI document is invalid:\n${JSON.stringify(validation.errors, null, 2)}`,
  );
}

step("generating TypeScript types");
writeFileSync(join(output, "mosaic.ts"), generateTypes(readJson("schema.json") as MosaicSchema));

step("recording API responses");
run("php", ["vendor/bin/pest", "--filter=records real responses"], {
  MOSAIC_CONTRACT_OUTPUT: join(output, "responses.json"),
});
const responses = readJson("responses.json") as RecordedResponse[];

step(`validating ${responses.length} responses against the OpenAPI document`);
const ajv = new Ajv2020({ strict: false, validateFormats: false, allErrors: true });
ajv.addSchema(openapi, "openapi");
const failures: string[] = [];
for (const response of responses) {
  const ref = `openapi#/${pointer("paths", response.path, response.method, "responses", "200", "content", "application/json", "schema")}`;
  const validate = ajv.getSchema(ref);
  if (validate === undefined) {
    failures.push(`${response.method.toUpperCase()} ${response.path}: no response schema`);
  } else if (!validate(response.body)) {
    failures.push(
      `${response.method.toUpperCase()} ${response.path} (${response.kind}): ${ajv.errorsText(validate.errors)}`,
    );
  }
}
if (failures.length > 0) {
  throw new Error(`Responses do not match the OpenAPI document:\n${failures.join("\n")}`);
}

step("type checking responses against the generated types");
const lines = [
  'import type { ActionResult, CursorPage, MetricResult, Page, RelationItem, SearchResult, WithIncludes } from "@mosaickit/client";',
  'import type { MosaicResources as R } from "./mosaic.ts";',
  "",
  ...responses.map(
    (response, index) =>
      `export const response${index} = ${JSON.stringify(response.body)} satisfies ${expectedType(response)};`,
  ),
  "",
];
writeFileSync(join(output, "responses.ts"), lines.join("\n"));
execFileSync(join(root, "node_modules", ".bin", "tsc"), ["-p", join(demo, "contract")], {
  cwd: demo,
  stdio: "inherit",
});

step("passed");
