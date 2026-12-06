import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BadgeCheck, Boxes, CalendarClock, MessageSquareQuote, Truck } from "lucide-react";
import { getT, fmt } from "@/lib/i18n";
import { formatDate, formatTime, durationLabel } from "@/lib/i18n/fmt";
import { getDb } from "@/lib/db/server";
import { getTrip, acceptedTypes } from "@/lib/services/trips";
import { carrierReviews } from "@/lib/services/bookings";
import { balance } from "@/lib/services/ledger";
import { currentUser } from "@/lib/session";
import { cityName, roadKm } from "@/lib/cities";
import { nowIso } from "@/lib/db";
import { Stars } from "@/components/ui";
import { BookingWizard } from "./BookingWizard";
import { MapLazy } from "@/components/MapLazy";

export const metadata = { title: "Réserver un trajet" };

export default async function TripPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kg?: string; pickup?: string; dropoff?: string }> }) {
  const { id } = await params;
  const { kg, pickup, dropoff } = await searchParams;
  const { t, locale } = await getT();
  const db = getDb();
  const trip = getTrip(db, id);
  if (!trip) notFound();
  const user = await currentUser();
  const reviews = carrierReviews(db, trip.carrier_id, 4);
  const available = trip.status === "OPEN" && trip.depart_at > nowIso();
  const types = acceptedTypes(trip);

  return (
    <div className="container-g pb-24 pt-6">
      <Link href={`/trajets?from=${trip.from_city}&to=${trip.to_city}`} className="inline-flex items-center gap-2 rounded-full py-2 text-sm font-bold text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
        {t.trip.back}
      </Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_26rem]">
        <div className="min-w-0">
          <p className="font-bold capitalize text-ink-soft">{formatDate(trip.depart_at, locale, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="mt-1 text-4xl font-extrabold sm:text-5xl">
            {cityName(trip.from_city, locale)}
            <span className="mx-3 text-orange" aria-hidden>{locale === "ar" ? "←" : "→"}</span>
            {cityName(trip.to_city, locale)}
          </h1>
          <p className="mt-2 text-ink-soft">{fmt(t.trip.km, { km: roadKm(trip.from_city, trip.to_city) })}</p>

          {/* Feuille de route */}
          <ol className="mt-8 grid gap-0 rounded-[1.5rem] border border-line bg-white p-6">
            <li className="grid grid-cols-[4rem_auto_1fr] gap-4">
              <span className="text-xl font-extrabold num">{formatTime(trip.depart_at, locale)}</span>
              <span className="flex flex-col items-center" aria-hidden>
                <span className="mt-1.5 size-3.5 rounded-full border-[3px] border-royal bg-white" />
                <span className="w-0.5 flex-1 bg-[repeating-linear-gradient(180deg,var(--color-sand-300)_0_6px,transparent_6px_11px)]" />
              </span>
              <span className="pb-8">
                <span className="block text-lg font-extrabold">{cityName(trip.from_city, locale)}</span>
                <span className="text-sm text-ink-soft">{t.trip.depart}</span>
              </span>
            </li>
            <li className="grid grid-cols-[4rem_auto_1fr] gap-4">
              <span className="text-xl font-extrabold num">{formatTime(trip.arrive_at, locale)}</span>
              <span className="mt-1.5 size-3.5 rounded-full bg-orange" aria-hidden />
              <span>
                <span className="block text-lg font-extrabold">{cityName(trip.to_city, locale)}</span>
                <span className="text-sm text-ink-soft">{t.trip.arrive} · {durationLabel(trip.depart_at, trip.arrive_at)}</span>
              </span>
            </li>
          </ol>

          <div className="mt-6 rounded-[1.5rem] border border-line bg-white p-1.5">
            <MapLazy height={240} interactive={false} routes={[{ from: trip.from_city, to: trip.to_city, trips: 1 }]} focus={{ from: trip.from_city, to: trip.to_city }} />
          </div>

          <dl className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-sand/50 p-4">
              <dt className="flex items-center gap-2 text-sm font-bold text-ink-soft"><Boxes className="size-4" aria-hidden />{t.trip.capacity}</dt>
              <dd className="mt-1 text-xl font-extrabold num">{Math.round(trip.remaining_kg)} kg</dd>
            </div>
            <div className="rounded-2xl bg-sand/50 p-4">
              <dt className="flex items-center gap-2 text-sm font-bold text-ink-soft"><Truck className="size-4" aria-hidden />{t.trip.vehicle}</dt>
              <dd className="mt-1 font-extrabold">{trip.vehicle ?? "—"}</dd>
            </div>
            <div className="rounded-2xl bg-sand/50 p-4">
              <dt className="flex items-center gap-2 text-sm font-bold text-ink-soft"><CalendarClock className="size-4" aria-hidden />{t.trip.accepts}</dt>
              <dd className="mt-1 text-sm font-bold">{types.map((x) => t.types[x]).join(", ")}</dd>
            </div>
          </dl>

          {trip.notes && (
            <figure className="mt-6 flex gap-3 rounded-2xl border border-line bg-white p-5">
              <MessageSquareQuote className="size-5 shrink-0 text-orange" aria-hidden />
              <figcaption>
                <span className="block text-sm font-bold">{t.trip.notes}</span>
                <span className="text-ink-soft">{trip.notes}</span>
              </figcaption>
            </figure>
          )}

          {/* Transporteur */}
          <section className="mt-10" aria-labelledby="carrier">
            <h2 id="carrier" className="text-xl font-extrabold">{t.trip.about}</h2>
            <div className="mt-4 flex items-center gap-4">
              <span className="grid size-14 place-items-center rounded-[1rem] bg-royal text-xl font-extrabold text-white" aria-hidden>
                {trip.company_name.slice(0, 1)}
              </span>
              <div>
                <p className="flex items-center gap-1.5 text-lg font-extrabold">
                  {trip.company_name}
                  <BadgeCheck className="size-5 text-royal" aria-label={t.carrier.VERIFIED} />
                </p>
                <p className="flex flex-wrap items-center gap-3 text-sm text-ink-soft">
                  <Stars value={trip.rating_avg} count={trip.rating_count} />
                  <span>{fmt(t.results.deliveries, { n: trip.deliveries })}</span>
                </p>
              </div>
            </div>
            <h3 className="mt-8 font-extrabold">{t.trip.reviews}</h3>
            {reviews.length === 0 ? (
              <p className="mt-2 text-ink-soft">{t.trip.noReviews}</p>
            ) : (
              <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                {reviews.map((r, i) => (
                  <li key={i} className="rounded-2xl border border-line bg-white p-4">
                    <Stars value={r.rating} />
                    {r.comment && <p className="mt-2">{r.comment}</p>}
                    <p className="mt-2 text-sm text-ink-soft">{r.client_name.split(" ")[0]} — {cityName(r.from_city, locale)} / {cityName(r.to_city, locale)}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          {!available ? (
            <div className="rounded-[1.5rem] border border-line bg-white p-6 font-bold">{t.trip.unavailable}</div>
          ) : !user ? (
            <div className="rounded-[1.5rem] border border-line bg-white p-6">
              <p className="text-lg font-extrabold">{t.book.loginToBook}</p>
              <div className="mt-4 grid gap-2">
                <Link href={`/connexion?next=/trajets/${trip.id}`} className="btn btn-primary">{t.nav.login}</Link>
                <Link href={`/inscription?next=/trajets/${trip.id}`} className="btn btn-ghost">{t.nav.signup}</Link>
              </div>
            </div>
          ) : user.role !== "CLIENT" ? (
            <div className="rounded-[1.5rem] border border-line bg-white p-6 font-bold">{t.book.onlyClients}</div>
          ) : (
            <BookingWizard
              trip={{ id: trip.id, remainingKg: trip.remaining_kg, pricePerKg: trip.price_per_kg, minPrice: trip.min_price, types }}
              initialKg={Number(kg) > 0 ? Math.min(Number(kg), trip.remaining_kg) : 10}
              walletBalance={balance(db, user.id)}
              pickup={pickup?.slice(0, 200)}
              dropoff={dropoff?.slice(0, 200)}
            />
          )}
        </aside>
      </div>
    </div>
  );
}
