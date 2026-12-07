import { LoginPage } from "@mosaickit/react";
import type { ReactElement } from "react";
import { brand, fortify } from "../../client.ts";
import { currentLocale, LocaleSwitcher } from "../../locale.tsx";

export default function Login({
  status,
  redirectTo,
}: {
  status: string | null;
  redirectTo: string;
}): ReactElement {
  return (
    <LoginPage
      fortify={fortify}
      brand={brand}
      locale={currentLocale()}
      status={status}
      redirectTo={redirectTo}
      notice={
        <div className="demo-login-notice">
          <p className="demo-hint">
            {currentLocale() === "pl" ? "Konto demo" : "Demo account"}: admin@example.com / password
          </p>
          <LocaleSwitcher />
        </div>
      }
    />
  );
}
