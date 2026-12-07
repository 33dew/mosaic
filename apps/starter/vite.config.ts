import react from "@vitejs/plugin-react";
import laravel from "laravel-vite-plugin";
import { defineConfig, type UserConfig } from "vite";

const config: UserConfig = defineConfig({
  build: { chunkSizeWarningLimit: 800 },
  plugins: [laravel({ input: ["resources/js/admin.tsx"], refresh: true }), react()],
});

export default config;
