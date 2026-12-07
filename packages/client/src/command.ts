import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { generateTypes } from "./generator.ts";
import type { MosaicSchema } from "./schema.ts";

const usage = `Usage: mosaic generate --input <schema.json | url> --output <file.ts> [--token <token>] [--import-from <module>]

The input is the output of "php artisan mosaic:schema" or the URL of an endpoint that returns it.`;

function isSchema(value: unknown): value is MosaicSchema {
  return (
    typeof value === "object" &&
    value !== null &&
    "resources" in value &&
    Array.isArray(value.resources)
  );
}

async function loadSchema(input: string, token: string | undefined): Promise<MosaicSchema> {
  let parsed: unknown;
  if (/^https?:\/\//.test(input)) {
    const response = await fetch(input, {
      headers: {
        Accept: "application/json",
        ...(token === undefined ? {} : { Authorization: `Bearer ${token}` }),
      },
    });
    if (!response.ok) {
      throw new Error(`Fetching the schema failed with status ${response.status}.`);
    }
    parsed = await response.json();
  } else {
    parsed = JSON.parse(await readFile(resolve(input), "utf8"));
  }
  const schema =
    typeof parsed === "object" && parsed !== null && "data" in parsed ? parsed.data : parsed;
  if (!isSchema(schema)) {
    throw new Error("The input is not a Mosaic schema.");
  }
  return schema;
}

export async function run(argv: string[]): Promise<number> {
  const { positionals, values } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      input: { type: "string", short: "i" },
      output: { type: "string", short: "o" },
      token: { type: "string" },
      "import-from": { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });

  if (
    values.help === true ||
    positionals[0] !== "generate" ||
    values.input === undefined ||
    values.output === undefined
  ) {
    process.stderr.write(`${usage}\n`);
    return values.help === true ? 0 : 1;
  }

  const schema = await loadSchema(values.input, values.token ?? process.env.MOSAIC_TOKEN);
  const output = resolve(values.output);
  await mkdir(dirname(output), { recursive: true });
  await writeFile(
    output,
    generateTypes(
      schema,
      values["import-from"] === undefined ? {} : { importFrom: values["import-from"] },
    ),
  );
  process.stdout.write(`Generated types for ${schema.resources.length} resources in ${output}\n`);
  return 0;
}
