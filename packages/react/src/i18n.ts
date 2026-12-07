import { type AuthLabels, defaultAuthLabels, defaultLabels, type PanelLabels } from "./labels.ts";
import { plAuthLabels, plLabels } from "./locales/pl.ts";

interface LabelSet {
  panel: PanelLabels;
  auth: AuthLabels;
}

const labelSets: Record<string, LabelSet> = {
  en: { panel: defaultLabels, auth: defaultAuthLabels },
  pl: { panel: plLabels, auth: plAuthLabels },
};

export const panelLanguages: readonly string[] = Object.keys(labelSets);

function labelSet(locale: string | undefined): LabelSet {
  const language = (locale ?? "en").split(/[-_]/)[0]?.toLowerCase() ?? "en";
  return labelSets[language] ?? (labelSets.en as LabelSet);
}

export function panelLabels(locale?: string): PanelLabels {
  return labelSet(locale).panel;
}

export function authLabels(locale?: string): AuthLabels {
  return labelSet(locale).auth;
}
