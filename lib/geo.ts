/**
 * Recherche d'adresses (géocodage) via Nominatim / OpenStreetMap, limitée au Maroc.
 * Appelé uniquement côté serveur : cache mémoire + 1 requête/seconde max, comme l'exige la politique d'usage.
 * Pour un trafic important, remplacer l'URL par un fournisseur dédié (LocationIQ, MapTiler, Google…).
 */
export type Place = { label: string; short: string; lat: number; lng: number };

const BASE = "https://nominatim.openstreetmap.org";
const UA = "GhaDi/1.0 (plateforme de transport de colis, Maroc)";
const cache = new Map<string, Place[]>();
let last = 0;

async function throttled(url: string, lang: string) {
  const wait = Math.max(0, last + 1100 - Date.now());
  last = Date.now() + wait;
  if (wait) await new Promise((r) => setTimeout(r, wait));
  const res = await fetch(url, { headers: { "User-Agent": UA, "Accept-Language": lang === "ar" ? "ar,fr" : "fr,ar" }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`geocode ${res.status}`);
  return res.json();
}

type Raw = { display_name: string; lat: string; lon: string; name?: string; address?: Record<string, string> };

function toPlace(r: Raw): Place {
  const a = r.address ?? {};
  const locality = a.city || a.town || a.village || a.municipality || a.county || "";
  const first = r.name || a.road || a.neighbourhood || a.suburb || locality;
  const short = [first, locality && locality !== first ? locality : ""].filter(Boolean).join(", ");
  return { label: r.display_name, short: short || r.display_name.split(",").slice(0, 2).join(","), lat: Number(r.lat), lng: Number(r.lon) };
}

function remember(key: string, v: Place[]) {
  if (cache.size > 800) cache.delete(cache.keys().next().value as string);
  cache.set(key, v);
  return v;
}

export async function searchPlaces(q: string, lang = "fr"): Promise<Place[]> {
  const query = q.trim().slice(0, 120);
  if (query.length < 3) return [];
  const key = `s:${lang}:${query.toLowerCase()}`;
  if (cache.has(key)) return cache.get(key)!;
  const url = `${BASE}/search?format=jsonv2&addressdetails=1&countrycodes=ma&limit=6&q=${encodeURIComponent(query)}`;
  return remember(key, ((await throttled(url, lang)) as Raw[]).map(toPlace));
}

export async function reversePlace(lat: number, lng: number, lang = "fr"): Promise<Place | null> {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const key = `r:${lang}:${lat.toFixed(4)},${lng.toFixed(4)}`;
  if (cache.has(key)) return cache.get(key)![0] ?? null;
  const url = `${BASE}/reverse?format=jsonv2&addressdetails=1&zoom=17&lat=${lat}&lon=${lng}`;
  const r = (await throttled(url, lang)) as Raw & { error?: string };
  const p = r.error ? [] : [{ ...toPlace(r), lat, lng }];
  return remember(key, p)[0] ?? null;
}
