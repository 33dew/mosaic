import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://33dew.github.io",
  base: "/mosaic",
  trailingSlash: "always",
  integrations: [
    starlight({
      title: "Mosaic",
      description:
        "Declarative REST API, typed contract and admin panel for Laravel, from a single resource definition.",
      favicon: "/favicon.svg",
      social: [{ icon: "github", label: "GitHub", href: "https://github.com/33dew/mosaic" }],
      editLink: { baseUrl: "https://github.com/33dew/mosaic/edit/main/apps/docs/" },
      customCss: ["@tesseraui/tokens/tokens.css", "./src/styles/theme.css"],
      sidebar: [
        { label: "Start", items: [{ autogenerate: { directory: "start" } }] },
        { label: "Resources", items: [{ autogenerate: { directory: "resources" } }] },
        { label: "API", items: [{ autogenerate: { directory: "api" } }] },
        { label: "TypeScript client", items: [{ autogenerate: { directory: "client" } }] },
        { label: "Panel", items: [{ autogenerate: { directory: "panel" } }] },
        { label: "Advanced", items: [{ autogenerate: { directory: "advanced" } }] },
        { label: "Recipes", items: [{ autogenerate: { directory: "recipes" } }] },
      ],
    }),
  ],
});
