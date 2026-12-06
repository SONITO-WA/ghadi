import { getT } from "@/lib/i18n";
import { formatDate, formatTime } from "@/lib/i18n/fmt";
import { getDb } from "@/lib/db/server";
import { listAllTrips } from "@/lib/services/admin";
import { cityName } from "@/lib/cities";

export const metadata = { title: "Trajets" };

export default async function AdminTrips() {
  const { t, locale } = await getT();
  const trips = listAllTrips(getDb());
  return (
    <div className="grid gap-6">
      <h1 className="text-3xl font-extrabold">{t.admin.trips}</h1>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="bg-cream text-ink-soft">
            <tr>
              <th className="px-4 py-2.5 text-start">{t.space.route}</th>
              <th className="px-4 py-2.5 text-start">{t.space.date}</th>
              <th className="px-4 py-2.5 text-start">{t.shipment.carrier}</th>
              <th className="px-4 py-2.5 text-end">{t.trip.capacity}</th>
              <th className="px-4 py-2.5 text-end">{t.admin.kBookings}</th>
              <th className="px-4 py-2.5 text-start">{t.space.status}</th>
            </tr>
          </thead>
          <tbody>
            {trips.map((x) => (
              <tr key={x.id} className="border-t border-line/70">
                <td className="px-4 py-2.5 font-bold">{cityName(x.from_city, locale)} → {cityName(x.to_city, locale)}</td>
                <td className="px-4 py-2.5 whitespace-nowrap capitalize">{formatDate(x.depart_at, locale)} {formatTime(x.depart_at, locale)}</td>
                <td className="px-4 py-2.5">{x.company_name}</td>
                <td className="px-4 py-2.5 text-end num">{Math.round(x.remaining_kg)} / {x.capacity_kg} kg</td>
                <td className="px-4 py-2.5 text-end num">{x.bookings}</td>
                <td className="px-4 py-2.5"><span className="chip bg-cream">{x.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
