/** Montants stockés en centimes de dirham. */
export const dh = (dirhams: number) => Math.round(dirhams * 100);
export const toDh = (centimes: number) => centimes / 100;

export function formatMAD(centimes: number, locale: "fr" | "ar" = "fr") {
  const v = centimes / 100;
  const n = new Intl.NumberFormat(locale === "ar" ? "ar-MA" : "fr-MA", {
    maximumFractionDigits: v % 1 === 0 ? 0 : 2,
  }).format(v);
  return locale === "ar" ? `${n} درهم` : `${n} DH`;
}

/** Marge GhaDi prélevée sur chaque livraison (incluse dans le prix affiché au client). */
export const COMMISSION_RATE = 0.2;
export const MIN_WITHDRAWAL = dh(100);
