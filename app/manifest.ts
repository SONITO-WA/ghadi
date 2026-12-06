import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "GhaDi — ghadi ghadi, di m3ak hadi",
    short_name: "GhaDi",
    description: "Envoie tes colis sur les trajets retour des transporteurs vérifiés, partout au Maroc.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    display_override: ["window-controls-overlay", "standalone"],
    orientation: "portrait",
    background_color: "#FDF8F3",
    theme_color: "#0B3B91",
    lang: "fr-MA",
    dir: "auto",
    categories: ["business", "shopping", "travel"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Trouver un trajet", url: "/trajets", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Mes envois", url: "/espace/envois", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
