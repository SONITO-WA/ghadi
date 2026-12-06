"use client";

import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { LayerGroup, Map as LMap } from "leaflet";
import { BadgeCheck, Loader2, LocateFixed, MapPin, Package, Search, Star, X } from "lucide-react";
import { useT } from "./I18nProvider";
import { fmt } from "@/lib/i18n/fmt";
import { findCity } from "@/lib/cities";
import { formatMAD } from "@/lib/money";

type CityHit = { city: { slug: string; fr: string; ar: string; lat: number; lng: number }; km: number };
type Point = { lat: number; lng: number; label: string; short: string; city: CityHit };
type Trip = { id: string; from: string; to: string; departAt: string; arriveAt: string; remainingKg: number; price: number; company: string; rating: number; ratingCount: number; vehicle: string | null };
type Route = { from: string; to: string; trips: number };
type Field = "pickup" | "dropoff";

const pinHtml = (color: string, letter: string) =>
  `<div style="transform:translate(-50%,-100%);display:grid;place-items:center">
     <div style="width:34px;height:34px;border-radius:12px;background:${color};color:#fff;display:grid;place-items:center;font:800 14px var(--font-sans);box-shadow:0 8px 18px -6px rgba(7,26,62,.55);border:2px solid #fff">${letter}</div>
     <div style="width:3px;height:10px;background:${color};border-radius:2px;margin-top:-1px"></div>
   </div>`;

function arc(a: [number, number], b: [number, number], bend = 0.16, steps = 40): [number, number][] {
  const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1];
  const cx = mx - dy * bend, cy = my + dx * bend;
  return Array.from({ length: steps + 1 }, (_, i) => {
    const t = i / steps;
    return [(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * cx + t ** 2 * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * cy + t ** 2 * b[1]] as [number, number];
  });
}

/** Champ adresse avec suggestions (OpenStreetMap, Maroc uniquement). */
function AddressField({ field, value, active, onFocus, onPick, onClear, placeholder, color, letter }: {
  field: Field; value: Point | null; active: boolean; onFocus: () => void; onPick: (p: Point) => void; onClear: () => void; placeholder: string; color: string; letter: string;
}) {
  const { t, locale } = useT();
  const [q, setQ] = useState("");
  const [list, setList] = useState<Point[]>([]);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => setQ(value?.short ?? ""), [value]);
  useEffect(() => {
    if (!open || q.trim().length < 3 || q === value?.short) return setList([]);
    const id = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await fetch(`/api/geo/search?lang=${locale}&q=${encodeURIComponent(q)}`);
        setList(r.ok ? await r.json() : []);
      } finally {
        setBusy(false);
      }
    }, 400);
    return () => clearTimeout(id);
  }, [q, open, locale, value?.short]);

  return (
    <div className="relative">
      <div className={`flex items-center gap-3 rounded-2xl border-2 bg-white/80 px-3 transition-colors ${active ? "border-royal" : "border-transparent"}`}>
        <span className="grid size-8 shrink-0 place-items-center rounded-[10px] text-sm font-extrabold text-white" style={{ background: color }} aria-hidden>{letter}</span>
        <input
          value={q}
          onChange={(e) => (setQ(e.target.value), setOpen(true))}
          onFocus={() => (onFocus(), setOpen(true))}
          onBlur={() => setTimeout(() => setOpen(false), 180)}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-14 min-w-0 flex-1 bg-transparent font-semibold outline-none placeholder:font-normal placeholder:text-ink-soft"
          autoComplete="off"
          enterKeyHint="search"
        />
        {busy ? <Loader2 className="size-4 animate-spin text-ink-soft" aria-hidden /> : value ? (
          <button type="button" onClick={() => (onClear(), setQ(""))} className="grid size-9 place-items-center rounded-full hover:bg-sand/60" aria-label={t.common.close}><X className="size-4" /></button>
        ) : <Search className="size-4 text-ink-soft" aria-hidden />}
      </div>
      {value && (
        <p className="mt-1 ps-12 text-xs text-ink-soft">
          {fmt(t.picker.served, { city: value.city.city[locale], km: value.city.km })}
        </p>
      )}
      {open && list.length > 0 && (
        <ul className="absolute inset-x-0 top-[3.75rem] z-[1000] max-h-72 overflow-auto rounded-2xl border border-line bg-white p-1 shadow-2xl shadow-night/20" role="listbox" aria-label={placeholder}>
          {list.map((p, i) => (
            <li key={i} role="option" aria-selected={false}>
              <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => (onPick(p), setOpen(false))} className="flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-start hover:bg-royal-50">
                <MapPin className="mt-0.5 size-4 shrink-0 text-royal" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate font-bold">{p.short}</span>
                  <span className="block truncate text-xs text-ink-soft">{p.label}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <span className="sr-only">{field}</span>
    </div>
  );
}

export function MapPicker({ routes }: { routes: Route[] }) {
  const { t, locale } = useT();
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const layers = useRef<{ routes: LayerGroup; points: LayerGroup; trip: LayerGroup } | null>(null);
  const Lref = useRef<typeof import("leaflet") | null>(null);
  const [pickup, setPickup] = useState<Point | null>(null);
  const [dropoff, setDropoff] = useState<Point | null>(null);
  const [active, setActive] = useState<Field>("pickup");
  const [kg, setKg] = useState(10);
  const [trips, setTrips] = useState<Trip[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);
  const [hint, setHint] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const activeRef = useRef(active);
  activeRef.current = active;

  const name = useCallback((slug: string) => findCity(slug)?.[locale] ?? slug, [locale]);

  const reverse = useCallback(async (lat: number, lng: number): Promise<Point> => {
    const r = await fetch(`/api/geo/reverse?lang=${locale}&lat=${lat}&lng=${lng}`);
    return r.json();
  }, [locale]);

  const place = useCallback((field: Field, p: Point | null) => {
    if (field === "pickup") {
      setPickup(p);
      if (p) setActive("dropoff");
    } else setDropoff(p);
    setSelected(null);
  }, []);

  // Initialisation de la carte (une seule fois)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !el.current || map.current) return;
      Lref.current = L as unknown as typeof import("leaflet");
      const m = L.map(el.current, { zoomControl: false, attributionControl: true });
      // Vue Maroc, en laissant la place au panneau (à gauche sur ordinateur, en bas sur mobile).
      const wide = el.current.clientWidth >= 640;
      m.fitBounds(L.latLngBounds([[27.6, -13.2], [35.9, -1.2]]), {
        paddingTopLeft: wide ? [420, 20] : [10, 10],
        paddingBottomRight: wide ? [20, 20] : [10, Math.round(el.current.clientHeight * 0.55)],
      });
      L.control.zoom({ position: "bottomright" }).addTo(m);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 18,
        minZoom: 5,
      }).addTo(m);
      layers.current = { routes: L.layerGroup().addTo(m), trip: L.layerGroup().addTo(m), points: L.layerGroup().addTo(m) };
      map.current = m;
      // Toucher la carte place le point actif (départ puis arrivée), comme sur inDrive.
      m.on("click", async (e) => {
        const field = activeRef.current;
        setHint(t.common.loading);
        try {
          place(field, await reverse(e.latlng.lat, e.latlng.lng));
        } finally {
          setHint(null);
        }
      });
      new ResizeObserver(() => m.invalidateSize()).observe(el.current);
      setReady(true);
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Routes existantes (quand aucun trajet n'est choisi) : touchables pour pré-remplir départ/arrivée.
  useEffect(() => {
    const L = Lref.current, g = layers.current?.routes;
    if (!L || !g) return;
    g.clearLayers();
    if (pickup && dropoff) return;
    const max = Math.max(1, ...routes.map((r) => r.trips));
    for (const r of routes) {
      const A = findCity(r.from), B = findCity(r.to);
      if (!A || !B) continue;
      const line = L.polyline(arc([A.lat, A.lng], [B.lat, B.lng]), { color: "#0B3B91", weight: 2 + (r.trips / max) * 4, opacity: 0.55, lineCap: "round" }).addTo(g);
      line.bindTooltip(`${A[locale]} → ${B[locale]} · ${fmt(t.map.departures, { n: r.trips })}`, { sticky: true });
      line.on("mouseover", () => line.setStyle({ color: "#F47B20", opacity: 1 }));
      line.on("mouseout", () => line.setStyle({ color: "#0B3B91", opacity: 0.55 }));
      line.on("click", (e) => {
        L.DomEvent.stopPropagation(e);
        place("pickup", { lat: A.lat, lng: A.lng, label: A[locale], short: A[locale], city: { city: A, km: 0 } });
        setDropoff({ lat: B.lat, lng: B.lng, label: B[locale], short: B[locale], city: { city: B, km: 0 } });
      });
    }
  }, [ready, routes, pickup, dropoff, locale, t, place]);

  // Marqueurs départ / arrivée + trait entre les deux
  useEffect(() => {
    const L = Lref.current, g = layers.current?.points, m = map.current;
    if (!L || !g || !m) return;
    g.clearLayers();
    const icon = (c: string, l: string) => L.divIcon({ html: pinHtml(c, l), className: "", iconSize: [0, 0] });
    if (pickup) L.marker([pickup.lat, pickup.lng], { icon: icon("#071A3E", "A"), keyboard: false }).addTo(g);
    if (dropoff) L.marker([dropoff.lat, dropoff.lng], { icon: icon("#F47B20", "B"), keyboard: false }).addTo(g);
    if (pickup && dropoff) {
      L.polyline(arc([pickup.lat, pickup.lng], [dropoff.lat, dropoff.lng]), { color: "#F47B20", weight: 4, dashArray: "8 10", lineCap: "round" }).addTo(g);
      const wide = (el.current?.clientWidth ?? 0) >= 640;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      m[still ? "fitBounds" : "flyToBounds"](L.latLngBounds([[pickup.lat, pickup.lng], [dropoff.lat, dropoff.lng]]), {
        paddingTopLeft: wide ? [440, 60] : [40, 60],
        paddingBottomRight: wide ? [60, 60] : [40, Math.round((el.current?.clientHeight ?? 600) * 0.6)],
        maxZoom: 11,
        duration: 0.8,
      });
    } else if (pickup || dropoff) {
      const p = (pickup ?? dropoff)!;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) m.setView([p.lat, p.lng], Math.max(m.getZoom(), 12));
      else m.flyTo([p.lat, p.lng], Math.max(m.getZoom(), 12), { duration: 0.8 });
    }
  }, [ready, pickup, dropoff]);

  // Trajets disponibles entre les villes desservies les plus proches
  useEffect(() => {
    if (!pickup || !dropoff) return setTrips(null);
    const from = pickup.city.city.slug, to = dropoff.city.city.slug;
    if (from === to) return setTrips([]);
    let stop = false;
    setTrips(null);
    fetch(`/api/trips?from=${from}&to=${to}&kg=${kg}`).then((r) => r.json()).then((j) => !stop && setTrips(j));
    return () => {
      stop = true;
    };
  }, [pickup, dropoff, kg]);

  // Trajet sélectionné : surligné sur la carte
  useEffect(() => {
    const L = Lref.current, g = layers.current?.trip;
    if (!L || !g) return;
    g.clearLayers();
    const tr = trips?.find((x) => x.id === selected);
    const A = tr && findCity(tr.from), B = tr && findCity(tr.to);
    if (A && B) L.polyline(arc([A.lat, A.lng], [B.lat, B.lng], -0.12), { color: "#0B3B91", weight: 6, opacity: 0.9, lineCap: "round" }).addTo(g);
  }, [ready, selected, trips]);

  const locate = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          place("pickup", await reverse(pos.coords.latitude, pos.coords.longitude));
        } finally {
          setLocating(false);
        }
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const fmtDate = (iso: string) => new Intl.DateTimeFormat(locale === "ar" ? "ar-MA" : "fr-MA", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Casablanca" }).format(new Date(iso));
  const bookHref = (id: string) => `/trajets/${id}?kg=${kg}&pickup=${encodeURIComponent(pickup?.short ?? "")}&dropoff=${encodeURIComponent(dropoff?.short ?? "")}`;

  return (
    <div className="relative h-[calc(100dvh-5.5rem)] min-h-[560px] overflow-hidden">
      <div ref={el} className="ghadi-map absolute inset-0 z-0" role="application" aria-label={t.picker.mapLabel} />
      {hint && <div className="liquid absolute start-1/2 top-4 z-[500] -translate-x-1/2 rounded-full px-4 py-2 text-sm font-bold rtl:translate-x-1/2">{hint}</div>}

      {/* Panneau : à gauche sur ordinateur, feuille du bas sur mobile */}
      <section
        aria-label={t.picker.title}
        className="liquid liquid-solid absolute inset-x-2 bottom-2 z-[600] flex max-h-[62%] flex-col rounded-[1.75rem] p-4 sm:inset-x-auto sm:start-4 sm:top-4 sm:bottom-4 sm:max-h-none sm:w-[24rem]"
      >
        <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-ink/15 sm:hidden" aria-hidden />
        <h1 className="text-xl font-extrabold sm:text-2xl">{t.picker.title}</h1>
        <p className="text-sm text-ink-soft">{pickup && !dropoff ? t.picker.tapDropoff : !pickup ? t.picker.tapPickup : t.picker.ready}</p>

        <div className="relative mt-3 grid gap-2">
          <span className="pointer-events-none absolute start-[1.65rem] top-12 h-6 border-s-2 border-dashed border-sand-300" aria-hidden />
          <AddressField field="pickup" value={pickup} active={active === "pickup"} onFocus={() => setActive("pickup")} onPick={(p) => place("pickup", p)} onClear={() => (setPickup(null), setActive("pickup"))} placeholder={t.picker.from} color="#071A3E" letter="A" />
          <AddressField field="dropoff" value={dropoff} active={active === "dropoff"} onFocus={() => setActive("dropoff")} onPick={(p) => place("dropoff", p)} onClear={() => (setDropoff(null), setActive("dropoff"))} placeholder={t.picker.to} color="#F47B20" letter="B" />
        </div>

        <div className="mt-2 flex items-center gap-2">
          <button type="button" onClick={locate} disabled={locating} className="btn btn-ghost btn-sm bg-white/70">
            {locating ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <LocateFixed className="size-4" aria-hidden />}
            {t.picker.myPosition}
          </button>
          <label className="ms-auto flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-sm font-bold">
            <Package className="size-4 text-royal" aria-hidden />
            <input type="number" min={1} value={kg} onChange={(e) => setKg(Math.max(1, Number(e.target.value) || 1))} className="w-12 bg-transparent text-end outline-none num" aria-label={t.hero.weight} />
            {t.hero.kg}
          </label>
        </div>

        {/* Résultats */}
        <div className="mt-3 min-h-0 flex-1 overflow-auto">
          {pickup && dropoff ? (
            trips === null ? (
              <div className="grid gap-2" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="skeleton h-20" />)}</div>
            ) : trips.length === 0 ? (
              <div className="rounded-2xl bg-white/70 p-4 text-sm">
                <p className="font-bold">{t.results.none}</p>
                <p className="mt-1 text-ink-soft">{fmt(t.picker.noTrips, { from: name(pickup.city.city.slug), to: name(dropoff.city.city.slug) })}</p>
              </div>
            ) : (
              <ul className="grid gap-2" role="listbox" aria-label={t.results.titleAll}>
                {trips.map((x) => {
                  const on = selected === x.id;
                  return (
                    <li key={x.id} role="option" aria-selected={on} className={`rounded-2xl border-2 transition-colors ${on ? "border-royal bg-white" : "border-transparent bg-white/70 hover:bg-white"}`}>
                      <button type="button" onClick={() => setSelected(on ? null : x.id)} className="w-full p-3 text-start">
                        <span className="flex items-start justify-between gap-2">
                          <span className="min-w-0">
                            <span className="block font-extrabold capitalize">{fmtDate(x.departAt)}</span>
                            <span className="flex items-center gap-1 text-sm text-ink-soft"><BadgeCheck className="size-3.5 text-royal" aria-hidden />{x.company}{x.ratingCount > 0 && <><Star className="ms-1 size-3.5 fill-orange text-orange" aria-hidden />{x.rating.toFixed(1)}</>}</span>
                          </span>
                          <span className="text-lg font-extrabold text-royal num">{formatMAD(x.price, locale)}</span>
                        </span>
                      </button>
                      {on && <div className="px-3 pb-3"><Link href={bookHref(x.id)} className="btn btn-primary btn-sm w-full">{t.results.book}</Link></div>}
                    </li>
                  );
                })}
              </ul>
            )
          ) : (
            <p className="rounded-2xl bg-white/60 p-3 text-sm text-ink-soft">{routes.length ? t.picker.routesHint : t.picker.empty}</p>
          )}
        </div>
      </section>
    </div>
  );
}
