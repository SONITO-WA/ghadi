import type { Metadata } from "next";
import { getT, fmt } from "@/lib/i18n";
import { getDb } from "@/lib/db/server";
import { searchTrips, estimatePrice } from "@/lib/services/trips";
import { cityName, findCity } from "@/lib/cities";
import { formatDate, formatTime, durationLabel } from "@/lib/i18n/fmt";
import { ResultsList, type ResultTrip } from "./ResultsList";
import { SearchBar } from "./SearchBar";
import { MapLazy } from "@/components/MapLazy";
import { popularRoutes } from "@/lib/services/trips";

export const metadata: Metadata = { title: "Trajets" };

export default async function TripsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { t, locale } = await getT();
  const kg = Number(sp.kg) > 0 ? Number(sp.kg) : undefined;
  const from = findCity(sp.from)?.slug;
  const to = findCity(sp.to)?.slug;
  const trips = searchTrips(getDb(), { from: sp.from, to: sp.to, date: sp.date, kg, type: sp.type });
  const weight = kg ?? 10;

  const items: ResultTrip[] = trips.map((tr) => ({
    id: tr.id,
    from: tr.from_city,
    to: tr.to_city,
    departAt: tr.depart_at,
    arriveAt: tr.arrive_at,
    remainingKg: tr.remaining_kg,
    capacityKg: tr.capacity_kg,
    pricePerKg: tr.price_per_kg,
    price: estimatePrice(tr, weight),
    types: tr.accepted_types.split(","),
    vehicle: tr.vehicle,
    company: tr.company_name,
    rating: tr.rating_avg,
    ratingCount: tr.rating_count,
    deliveries: tr.deliveries,
    dateLabel: formatDate(tr.depart_at, locale),
    departTime: formatTime(tr.depart_at, locale),
    arriveTime: formatTime(tr.arrive_at, locale),
    duration: durationLabel(tr.depart_at, tr.arrive_at),
    hour: Number(formatTime(tr.depart_at, "fr").slice(0, 2)),
    sameDay: sp.date ? tr.depart_at.slice(0, 10) === sp.date || new Date(tr.depart_at).toDateString() === new Date(`${sp.date}T12:00:00`).toDateString() : false,
  }));

  const mapRoutes = popularRoutes(getDb(), 60);

  const title = from && to ? fmt(t.results.title, { from: cityName(from, locale), to: cityName(to, locale) }) : from ? cityName(from, locale) : to ? cityName(to, locale) : t.results.titleAll;

  return (
    <div className="pb-24">
      <div className="relative z-30">
        <div className="container-g pt-4">
          <SearchBar initial={{ from: from ?? "", to: to ?? "", date: sp.date ?? "", kg: sp.kg ?? "" }} />
        </div>
      </div>
      <div className="container-g pt-8">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        <details className="group mt-5" open={items.length > 0 || undefined}>
          <summary className="inline-flex cursor-pointer list-none items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-bold [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">{t.map.title}</span>
            <span className="hidden group-open:inline">{t.common.close}</span>
          </summary>
          <div className="mt-3 rounded-[1.75rem] border border-line bg-white p-1.5">
            <MapLazy
              height={300}
              routes={mapRoutes.map((r) => ({ from: r.from_city, to: r.to_city, trips: r.trips, label: fmt(t.map.departures, { n: r.trips }) }))}
              focus={from && to ? { from, to } : undefined}
            />
          </div>
        </details>
        <ResultsList trips={items} weight={weight} />
      </div>
    </div>
  );
}
