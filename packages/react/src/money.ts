import type { MosaicFieldSchema } from "@mosaickit/client";

export interface MoneyFormat {
  currency: string;
  decimals: number;
}

export function moneyFormat(field: MosaicFieldSchema): MoneyFormat {
  const currency = field.meta?.currency;
  const decimals = field.meta?.decimals;
  return {
    currency: typeof currency === "string" ? currency : "USD",
    decimals: typeof decimals === "number" && Number.isInteger(decimals) ? decimals : 2,
  };
}

export function toMajorUnits(value: number, format: MoneyFormat): number {
  return value / 10 ** format.decimals;
}

export function toMinorUnits(value: number, format: MoneyFormat): number {
  return Math.round(value * 10 ** format.decimals);
}

export function moneyFormatOptions(format: MoneyFormat): Intl.NumberFormatOptions {
  return {
    style: "currency",
    currency: format.currency,
    minimumFractionDigits: format.decimals,
    maximumFractionDigits: format.decimals,
  };
}

export function formatMoney(value: number, format: MoneyFormat, locale?: string): string {
  return new Intl.NumberFormat(locale, moneyFormatOptions(format)).format(
    toMajorUnits(value, format),
  );
}
