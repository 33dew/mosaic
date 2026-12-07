import { ConfirmPasswordPage } from "@mosaickit/react";
import type { ReactElement } from "react";
import { brand, fortify } from "../../client.ts";
import { currentLocale } from "../../locale.tsx";

export default function ConfirmPassword({ redirectTo }: { redirectTo: string }): ReactElement {
  return (
    <ConfirmPasswordPage
      fortify={fortify}
      brand={brand}
      locale={currentLocale()}
      redirectTo={redirectTo}
    />
  );
}
