import { cookies } from "next/headers";
import { fr, type Dict } from "./fr";
import { ar } from "./ar";

export type Locale = "fr" | "ar";
export type { Dict };
export const DICTS: Record<Locale, Dict> = { fr, ar };

export async function getLocale(): Promise<Locale> {
  const v = (await cookies()).get("lang")?.value;
  return v === "ar" ? "ar" : "fr";
}

export async function getT() {
  const locale = await getLocale();
  return { t: DICTS[locale], locale, dir: locale === "ar" ? ("rtl" as const) : ("ltr" as const) };
}

export { fmt } from "./fmt";
