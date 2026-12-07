import { TwoFactorChallenge } from "@mosaickit/react";
import type { ReactElement } from "react";
import { brand, fortify } from "../../client.ts";
import { currentLocale } from "../../locale.tsx";

export default function TwoFactorChallengePage({
  redirectTo,
}: {
  redirectTo: string;
}): ReactElement {
  return (
    <TwoFactorChallenge
      fortify={fortify}
      brand={brand}
      locale={currentLocale()}
      redirectTo={redirectTo}
    />
  );
}
