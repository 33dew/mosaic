import { defineConfig, type UserConfig } from "tsdown";

const config: UserConfig = defineConfig({
  entry: ["src/index.ts", "src/inertia.ts"],
  format: "esm",
  platform: "neutral",
  dts: true,
  unbundle: true,
  copy: [{ from: "src/styles.css", to: "dist" }],
});

export default config;
