import { execFileSync } from "node:child_process";
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

interface ComposerJson {
  repositories?: unknown;
  require: Record<string, string>;
}

interface PackageJson {
  version: string;
  scripts?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

interface TsConfig {
  extends?: string;
  compilerOptions?: Record<string, unknown>;
  include?: string[];
}

const starter = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const root = resolve(starter, "..", "..");
const skipped = ["export/", "composer.lock"];

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

function writeJson(file: string, value: unknown): void {
  writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);
}

function starterFiles(): string[] {
  const output = execFileSync(
    "git",
    ["ls-files", "--cached", "--others", "--exclude-standard", "-z"],
    {
      cwd: starter,
      encoding: "utf8",
    },
  );

  return output
    .split("\0")
    .filter((file) => file !== "" && !skipped.some((prefix) => file.startsWith(prefix)))
    .filter((file) => existsSync(join(starter, file)));
}

function clean(target: string): void {
  if (existsSync(join(target, ".git"))) {
    const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: target, encoding: "utf8" });

    for (const file of tracked.split("\0").filter((file) => file !== "")) {
      rmSync(join(target, file), { force: true });
    }

    return;
  }

  if (existsSync(target) && readdirSync(target).length > 0) {
    throw new Error(`${target} is not empty and is not a git repository.`);
  }

  mkdirSync(target, { recursive: true });
}

function exportStarter(target: string): void {
  const { version } = readJson<PackageJson>(join(root, "packages", "laravel", "package.json"));
  const [major, minor] = version.split(".");

  clean(target);

  for (const file of starterFiles()) {
    mkdirSync(dirname(join(target, file)), { recursive: true });
    cpSync(join(starter, file), join(target, file));
  }

  const composer = readJson<ComposerJson>(join(target, "composer.json"));
  delete composer.repositories;
  composer.require["mosaickit/laravel"] = `^${major}.${minor}`;
  writeJson(join(target, "composer.json"), composer);

  const npm = readJson<PackageJson>(join(target, "package.json"));
  if (npm.scripts !== undefined) {
    delete npm.scripts.export;
    npm.scripts.typecheck = "tsc -p .";
  }

  for (const name of Object.keys(npm.devDependencies ?? {})) {
    if (name.startsWith("@mosaickit/") && npm.devDependencies !== undefined) {
      npm.devDependencies[name] = `^${version}`;
    }
  }

  writeJson(join(target, "package.json"), npm);

  const base = readJson<TsConfig>(join(root, "tsconfig.base.json"));
  const tsconfig = readJson<TsConfig>(join(target, "tsconfig.json"));
  writeJson(join(target, "tsconfig.json"), {
    compilerOptions: { ...base.compilerOptions, ...tsconfig.compilerOptions },
    include: tsconfig.include,
  });
}

const target = process.argv[2];

if (target === undefined || target === "") {
  process.stderr.write("Usage: node export/export.ts <directory>\n");
  process.exit(1);
}

exportStarter(resolve(target));
process.stdout.write(`starter: exported to ${resolve(target)}\n`);
