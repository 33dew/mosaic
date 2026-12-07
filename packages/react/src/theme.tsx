import { Select } from "@tesseraui/react";
import {
  createThemeStylesheet,
  type DensityName,
  generateTheme,
  type ThemeName,
} from "@tesseraui/tokens";
import { type ReactElement, useEffect, useMemo, useState } from "react";
import type { PanelLabels } from "./labels.ts";

export type Appearance = ThemeName | "system";

export interface MosaicTheme {
  accent: string | Record<ThemeName, string>;
  gray?: string;
  radius?: number;
  fontUi?: string;
  fontMono?: string;
  density?: DensityName;
}

const appearances: readonly Appearance[] = ["system", "light", "dark"];
const storageKey = "mosaic-appearance";

export function themeStylesheet(theme: MosaicTheme): string {
  const generate = (appearance: ThemeName) =>
    generateTheme({
      accent: typeof theme.accent === "string" ? theme.accent : theme.accent[appearance],
      gray: theme.gray,
      appearance,
    });

  return createThemeStylesheet({
    light: generate("light"),
    dark: generate("dark"),
    radius: theme.radius,
    fontUi: theme.fontUi,
    fontMono: theme.fontMono,
    density: theme.density,
  });
}

export function ThemeStyle({ theme }: { theme: MosaicTheme }): ReactElement {
  const key = JSON.stringify(theme);
  const css = useMemo(() => themeStylesheet(JSON.parse(key) as MosaicTheme), [key]);

  return <style data-mosaic-theme="">{css}</style>;
}

function isAppearance(value: unknown): value is Appearance {
  return typeof value === "string" && (appearances as readonly string[]).includes(value);
}

function storedAppearance(): Appearance | null {
  try {
    const value = window.localStorage.getItem(storageKey);
    return isAppearance(value) ? value : null;
  } catch {
    return null;
  }
}

function storeAppearance(appearance: Appearance): void {
  try {
    window.localStorage.setItem(storageKey, appearance);
  } catch {
    return;
  }
}

export function applyAppearance(appearance: Appearance, root: HTMLElement): void {
  if (appearance === "system") {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = appearance;
  }
}

export function useAppearance(
  fallback: Appearance = "system",
  enabled = true,
): [Appearance, (appearance: Appearance) => void] {
  const [appearance, setAppearance] = useState<Appearance>(() => storedAppearance() ?? fallback);

  useEffect(() => {
    if (enabled) {
      applyAppearance(appearance, document.documentElement);
    }
  }, [appearance, enabled]);

  return [
    appearance,
    (next) => {
      storeAppearance(next);
      setAppearance(next);
    },
  ];
}

export function AppearanceSwitcher({
  value,
  onChange,
  labels,
}: {
  value: Appearance;
  onChange: (appearance: Appearance) => void;
  labels: PanelLabels;
}): ReactElement {
  return (
    <span className="mosaic-appearance" data-density="compact">
      <Select
        aria-label={labels.appearance}
        options={appearances.map((option) => ({
          value: option,
          label: labels.appearances[option],
        }))}
        value={value}
        onValueChange={(next: string | null) => {
          if (isAppearance(next)) {
            onChange(next);
          }
        }}
      />
    </span>
  );
}
