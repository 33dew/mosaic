import { defineConfig, type UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
  entry: ["src/index.ts", "src/react-query.ts", "src/cli.ts"],
  format: "esm",
  platform: "neutral",
  dts: true,
  external: ["@tanstack/react-query", /^node:/],
});

export default config;
