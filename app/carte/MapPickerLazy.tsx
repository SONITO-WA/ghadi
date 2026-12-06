"use client";

import dynamic from "next/dynamic";

/** Leaflet n'existe que dans le navigateur : la carte est chargée côté client uniquement. */
export const MapPickerLazy = dynamic(() => import("@/components/MapPicker").then((m) => m.MapPicker), {
  ssr: false,
  loading: () => <div className="skeleton h-[calc(100dvh-5.5rem)] min-h-[560px] w-full rounded-none" />,
});
