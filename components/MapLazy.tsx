"use client";

import dynamic from "next/dynamic";
import type { MapRoute } from "./TripsMap";

/** La carte (Leaflet ~40 Ko) n'est téléchargée que lorsqu'elle est affichée. */
const Inner = dynamic(() => import("./TripsMap").then((m) => m.TripsMap), {
  ssr: false,
  loading: () => <div className="skeleton w-full" style={{ height: 460, borderRadius: "1.75rem" }} />,
});

export function MapLazy(props: { routes: MapRoute[]; height?: number; focus?: { from: string; to: string }; interactive?: boolean }) {
  return <Inner {...props} />;
}
