---
title: Theming
description: Use a theme from the Tessera theme editor and switch between light and dark.
sidebar:
  order: 4
---

The panel is styled entirely with [Tessera](https://github.com/33dew/tessera) tokens, so a Tessera theme restyles all of it.

## The `theme` prop

Pass the settings of the Tessera theme editor:

```tsx
<MosaicPanel
  client={client}
  router={router}
  theme={{
    accent: { light: "#0B7A6A", dark: "#0F7F70" },
    gray: "#8F897F",
    radius: 8,
    fontUi: '"Inter Variable", system-ui, sans-serif',
    density: "compact",
  }}
/>
```

| Option | Meaning |
| --- | --- |
| `accent` | brand color, one for both appearances or `{ light, dark }` |
| `gray` | any gray to take hue and tint from |
| `radius` | control radius in pixels; the other radii follow |
| `fontUi` / `fontMono` | font stacks |
| `density` | `compact`, `default` or `comfortable` |

The panel generates the light and dark palettes with `@tesseraui/tokens`, including WCAG contrast adjustments, and injects them in the `tessera.theme` cascade layer. For pages outside the panel, such as the sign-in screens, render `<ThemeStyle theme={theme} />` or call `themeStylesheet(theme)` yourself.

## CSS from the editor

The editor can also export a `tessera-theme.css` file. Import it after Tessera's styles and skip the prop:

```ts
import "@tesseraui/react/styles.css";
import "@mosaickit/react/styles.css";
import "./tessera-theme.css";
```

## Light and dark

The top bar has a switcher with `System`, `Light` and `Dark`. The choice is stored in `localStorage` (`mosaic-appearance`) and applied as `data-theme` on `<html>`.

| Prop | Meaning |
| --- | --- |
| `appearance` | initial appearance when nothing is stored |
| `appearanceSwitcher={false}` | hide the switcher; the panel then leaves `data-theme` alone unless `appearance` is set |

To avoid a flash of the wrong theme on load, set the attribute before the app starts:

```html
<script>
  try {
    const appearance = localStorage.getItem("mosaic-appearance");
    if (appearance === "light" || appearance === "dark") document.documentElement.dataset.theme = appearance;
  } catch {}
</script>
```
