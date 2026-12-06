"use client";

import { createContext, useContext } from "react";
import type { Dict } from "@/lib/i18n/fr";

type Ctx = { t: Dict; locale: "fr" | "ar" };
const I18n = createContext<Ctx | null>(null);

export function I18nProvider({ t, locale, children }: Ctx & { children: React.ReactNode }) {
  return <I18n.Provider value={{ t, locale }}>{children}</I18n.Provider>;
}

export function useT() {
  const v = useContext(I18n);
  if (!v) throw new Error("useT hors I18nProvider");
  return v;
}
