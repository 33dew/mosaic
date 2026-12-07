import { ForgotPasswordPage } from "@mosaickit/react";
import type { ReactElement } from "react";
import { brand, fortify } from "../../client.ts";
import { currentLocale } from "../../locale.tsx";

export default function ForgotPassword({ status }: { status: string | null }): ReactElement {
  return (
    <ForgotPasswordPage fortify={fortify} brand={brand} locale={currentLocale()} status={status} />
  );
}
