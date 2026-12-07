import { ResetPasswordPage } from "@mosaickit/react";
import type { ReactElement } from "react";
import { brand, fortify } from "../../client.ts";
import { currentLocale } from "../../locale.tsx";

export default function ResetPassword({
  token,
  email,
}: {
  token: string;
  email: string | null;
}): ReactElement {
  return (
    <ResetPasswordPage
      fortify={fortify}
      brand={brand}
      locale={currentLocale()}
      token={token}
      email={email ?? ""}
    />
  );
}
