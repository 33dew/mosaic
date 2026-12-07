import { xsrfHeaders } from "@mosaickit/react";
import { Select } from "@tesseraui/react";
import { type ReactElement, useState } from "react";

const languages: Record<string, string> = { en: "English", pl: "Polski" };

export function currentLocale(): string {
  return document.documentElement.lang || "en";
}

async function switchLocale(locale: string): Promise<void> {
  const body = new FormData();
  body.set("locale", locale);
  await fetch("/locale", {
    method: "POST",
    body,
    credentials: "same-origin",
    headers: { Accept: "application/json", ...xsrfHeaders() },
  });
  window.location.reload();
}

export function LocaleSwitcher(): ReactElement {
  const [locale, setLocale] = useState(currentLocale);

  return (
    <span className="demo-locale" data-density="compact">
      <Select
        aria-label={locale === "pl" ? "Język" : "Language"}
        options={Object.entries(languages).map(([value, label]) => ({ value, label }))}
        value={locale}
        onValueChange={(next: string | null) => {
          if (next !== null && next !== locale) {
            setLocale(next);
            void switchLocale(next);
          }
        }}
      />
    </span>
  );
}
