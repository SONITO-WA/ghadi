"use client";

import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { Map as LMap } from "leaflet";
import { findCity } from "@/lib/cities";
import { useT } from "./I18nProvider";

export type MapRoute = { from: string; to: string; trips: number; label?: string };

/** Arc légèrement courbé entre deux villes (les allers et retours ne se superposent pas). */
function arc(a: [number, number], b: [number, number], bend = 0.18, steps = 32): [number, number][] {
  const [lat1, lng1] = a;
  const [lat2, lng2] = b;
  const mx = (lat1 + lat2) / 2;
  const my = (lng1 + lng2) / 2;
  const dx = lat2 - lat1;
  const dy = lng2 - lng1;
  const cx = mx - dy * bend;
  const cy = my + dx * bend;
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push([(1 - t) ** 2 * lat1 + 2 * (1 - t) * t * cx + t ** 2 * lat2, (1 - t) ** 2 * lng1 + 2 * (1 - t) * t * cy + t ** 2 * lng2]);
  }
  return pts;
}

/**
 * Carte interactive des trajets disponibles. Chargée uniquement côté navigateur (Leaflet),
 * fond de carte CARTO Voyager (gratuit, sans clé). Cliquer une route ouvre ses trajets.
 */
export function TripsMap({ routes, height = 460, focus, interactive = true }: { routes: MapRoute[]; height?: number; focus?: { from: string; to: string }; interactive?: boolean }) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<LMap | null>(null);
  const router = useRouter();
  const { locale } = useT();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import("leaflet")).default;
      if (cancelled || !el.current || map.current) return;
      const m = L.map(el.current, {
        zoomControl: interactive,
        scrollWheelZoom: false,
        dragging: interactive,
        doubleClickZoom: interactive,
        touchZoom: interactive,
        attributionControl: true,
      });
      map.current = m;
      // Tuiles OpenStreetMap (gratuites, attribution obligatoire). En production à fort trafic :
      // utilisez un fournisseur dédié (MapTiler, Stadia…) en changeant seulement cette URL.
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 12,
        minZoom: 4,
      }).addTo(m);
      m.on("click", () => m.scrollWheelZoom.enable());

      const name = (slug: string) => findCity(slug)?.[locale] ?? slug;
      const used = new Map<string, number>();
      const bounds: [number, number][] = [];
      const max = Math.max(1, ...routes.map((r) => r.trips));

      for (const r of routes) {
        const A = findCity(r.from);
        const B = findCity(r.to);
        if (!A || !B) continue;
        const isFocus = focus && focus.from === A.slug && focus.to === B.slug;
        const dim = focus && !isFocus;
        const pts = arc([A.lat, A.lng], [B.lat, B.lng]);
        const line = L.polyline(pts, {
          color: isFocus ? "#F47B20" : "#0B3B91",
          weight: isFocus ? 5 : 2 + (r.trips / max) * 4,
          opacity: dim ? 0.18 : 0.75,
          lineCap: "round",
        }).addTo(m);
        if (!dim) {
          line.bindTooltip(`${name(A.slug)} → ${name(B.slug)}${r.label ? ` · ${r.label}` : ""}`, { sticky: true, direction: "top" });
          if (interactive) {
            line.on("mouseover", () => line.setStyle({ color: "#F47B20", opacity: 1 }));
            line.on("mouseout", () => line.setStyle({ color: isFocus ? "#F47B20" : "#0B3B91", opacity: 0.75 }));
            line.on("click", () => router.push(`/trajets?from=${A.slug}&to=${B.slug}`));
          }
        }
        used.set(A.slug, (used.get(A.slug) ?? 0) + r.trips);
        if (!used.has(B.slug)) used.set(B.slug, 0);
        if (!focus || isFocus) bounds.push([A.lat, A.lng], [B.lat, B.lng]);
      }

      const hubs = new Set([...used.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k));
      for (const [slug, departures] of used) {
        const c = findCity(slug)!;
        const strong = !focus || slug === focus.from || slug === focus.to;
        const marker = L.circleMarker([c.lat, c.lng], {
          radius: strong ? 6 + Math.min(8, Math.sqrt(departures) * 1.6) : 4,
          color: "#FFFFFF",
          weight: 2,
          fillColor: focus && slug === focus.to ? "#F47B20" : "#071A3E",
          fillOpacity: strong ? 1 : 0.35,
        }).addTo(m);
        marker.bindTooltip(name(slug), { permanent: focus ? strong : hubs.has(slug) && departures > 0, direction: "right", offset: [8, 0], className: "" });
        if (interactive) marker.on("click", () => router.push(`/trajets?from=${slug}`));
      }

      // La carte peut naître dans un conteneur caché (<details> fermé) : on la recalcule quand il devient visible.
      const ro = new ResizeObserver(() => {
        m.invalidateSize();
        if (bounds.length) m.fitBounds(L.latLngBounds(bounds), { padding: [36, 36], maxZoom: focus ? 8 : 7 });
      });
      ro.observe(el.current);
      m.on("unload", () => ro.disconnect());
      if (bounds.length) m.fitBounds(L.latLngBounds(bounds), { padding: [36, 36], maxZoom: focus ? 8 : 7 });
      else m.setView([31.8, -7.1], 5);
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, [routes, focus, interactive, locale, router]);

  return <div ref={el} className="ghadi-map relative z-0 w-full overflow-hidden rounded-[1.75rem]" style={{ height }} role="region" aria-label="Carte des trajets" />;
}
