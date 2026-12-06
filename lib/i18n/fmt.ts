/** Remplit les gabarits « {clé} ». Utilisable côté serveur et client. */
export const fmt = (s: string, v: Record<string, string | number> = {}) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

export function formatDate(iso: string, locale: "fr" | "ar", opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short" }) {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : "fr-MA", { timeZone: "Africa/Casablanca", ...opts }).format(new Date(iso));
}

export function formatTime(iso: string, locale: "fr" | "ar") {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : "fr-MA", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca", hourCycle: "h23" }).format(new Date(iso));
}

export function durationLabel(fromIso: string, toIso: string) {
  const m = Math.round((Date.parse(toIso) - Date.parse(fromIso)) / 60000);
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h} h ${String(r).padStart(2, "0")}` : `${h} h`;
}
