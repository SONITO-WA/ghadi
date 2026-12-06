import { getDb } from "@/lib/db/server";
import { popularRoutes } from "@/lib/services/trips";
import { MapPickerLazy } from "./MapPickerLazy";

export const metadata = { title: "Carte des trajets" };

/** Carte plein écran : choisir départ et arrivée par adresse ou en touchant la carte, puis un trajet. */
export default function MapPage() {
  const routes = popularRoutes(getDb(), 80).map((r) => ({ from: r.from_city, to: r.to_city, trips: r.trips }));
  return (
    <div>
      <MapPickerLazy routes={routes} />
    </div>
  );
}
