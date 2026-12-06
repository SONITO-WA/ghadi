/** Villes desservies — coordonnées approximatives pour la mini-carte et l'estimation de distance. */
export type City = { slug: string; fr: string; ar: string; lat: number; lng: number };

export const CITIES: City[] = [
  { slug: "tanger", fr: "Tanger", ar: "طنجة", lat: 35.7595, lng: -5.834 },
  { slug: "tetouan", fr: "Tétouan", ar: "تطوان", lat: 35.5785, lng: -5.3684 },
  { slug: "rabat", fr: "Rabat", ar: "الرباط", lat: 34.0209, lng: -6.8416 },
  { slug: "kenitra", fr: "Kénitra", ar: "القنيطرة", lat: 34.261, lng: -6.5802 },
  { slug: "casablanca", fr: "Casablanca", ar: "الدار البيضاء", lat: 33.5731, lng: -7.5898 },
  { slug: "el-jadida", fr: "El Jadida", ar: "الجديدة", lat: 33.2316, lng: -8.5007 },
  { slug: "fes", fr: "Fès", ar: "فاس", lat: 34.0181, lng: -5.0078 },
  { slug: "meknes", fr: "Meknès", ar: "مكناس", lat: 33.8935, lng: -5.5473 },
  { slug: "oujda", fr: "Oujda", ar: "وجدة", lat: 34.6814, lng: -1.9086 },
  { slug: "beni-mellal", fr: "Béni Mellal", ar: "بني ملال", lat: 32.3373, lng: -6.3498 },
  { slug: "marrakech", fr: "Marrakech", ar: "مراكش", lat: 31.6295, lng: -7.9811 },
  { slug: "essaouira", fr: "Essaouira", ar: "الصويرة", lat: 31.5085, lng: -9.7595 },
  { slug: "agadir", fr: "Agadir", ar: "أكادير", lat: 30.4278, lng: -9.5981 },
  { slug: "taroudant", fr: "Taroudant", ar: "تارودانت", lat: 30.4703, lng: -8.877 },
  { slug: "ouarzazate", fr: "Ouarzazate", ar: "ورزازات", lat: 30.9189, lng: -6.8934 },
  { slug: "tiznit", fr: "Tiznit", ar: "تيزنيت", lat: 29.6974, lng: -9.7316 },
  { slug: "laayoune", fr: "Laâyoune", ar: "العيون", lat: 27.1253, lng: -13.1625 },
  { slug: "dakhla", fr: "Dakhla", ar: "الداخلة", lat: 23.6848, lng: -15.958 },
];

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9؀-ۿ]+/g, "-")
    .replace(/^-|-$/g, "");

/** Retrouve une ville par slug, nom FR (accents ignorés) ou nom AR. */
export function findCity(input: string | null | undefined): City | undefined {
  if (!input) return undefined;
  const n = norm(input);
  return CITIES.find((c) => c.slug === n || norm(c.fr) === n || c.ar === input.trim());
}

export function cityName(slug: string, locale: "fr" | "ar" = "fr") {
  const c = findCity(slug);
  return c ? c[locale] : slug;
}

/** Distance à vol d'oiseau ×1,25 (approximation routière), en km. */
export function roadKm(a: string, b: string) {
  const A = findCity(a);
  const B = findCity(b);
  if (!A || !B) return 0;
  const R = 6371;
  const dLat = ((B.lat - A.lat) * Math.PI) / 180;
  const dLng = ((B.lng - A.lng) * Math.PI) / 180;
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((A.lat * Math.PI) / 180) * Math.cos((B.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 1.25);
}

export const PARCEL_TYPES = ["DOCUMENTS", "SMALL", "MEDIUM", "LARGE", "FURNITURE", "FOOD", "FRAGILE"] as const;
export type ParcelType = (typeof PARCEL_TYPES)[number];

/** Ville desservie la plus proche d'un point (adresse choisie sur la carte), avec la distance en km. */
export function nearestCity(lat: number, lng: number): { city: City; km: number } {
  let best = CITIES[0];
  let bestKm = Infinity;
  for (const c of CITIES) {
    const dLat = ((c.lat - lat) * Math.PI) / 180;
    const dLng = ((c.lng - lng) * Math.PI) / 180;
    const h = Math.sin(dLat / 2) ** 2 + Math.cos((lat * Math.PI) / 180) * Math.cos((c.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
    const km = 2 * 6371 * Math.asin(Math.sqrt(h));
    if (km < bestKm) (best = c), (bestKm = km);
  }
  return { city: best, km: Math.round(bestKm) };
}
