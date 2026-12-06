import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getT, fmt } from "@/lib/i18n";
import { formatDate, formatTime } from "@/lib/i18n/fmt";
import { getDb } from "@/lib/db/server";
import { one } from "@/lib/db";
import { carrierTrips } from "@/lib/services/trips";
import { activeSubscription } from "@/lib/services/subscriptions";
import { cityName } from "@/lib/cities";
import { formatMAD } from "@/lib/money";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/ui";
import { cancelTripAction, updateTripAction } from "../actions";
import { PublishForm } from "./PublishForm";

export const metadata = { title: "Mes trajets" };

const STATUS_STYLE: Record<string, string> = { OPEN: "bg-ok-50 text-ok", FULL: "bg-royal-50 text-royal", DONE: "bg-line/60 text-ink-soft", CANCELLED: "bg-bad-50 text-bad" };

export default async function CarrierTrips() {
  const u = await requireUser("CARRIER");
  const { t, locale } = await getT();
  const db = getDb();
  const trips = carrierTrips(db, u.id);
  const sub = activeSubscription(db, u.id);
  const profile = one<{ verification: string; vehicle: string | null }>(db, "SELECT verification, vehicle FROM carrier_profiles WHERE user_id = ?", u.id);
  const now = new Date().toISOString();
  const upcoming = trips.filter((x) => x.depart_at > now && x.status !== "CANCELLED");
  const past = trips.filter((x) => !upcoming.includes(x)).slice(0, 12);

  return (
    <div className="grid gap-10">
      <section aria-labelledby="pub" className="rounded-[1.75rem] border border-line bg-white p-5 sm:p-7">
        <h1 id="pub" className="text-2xl font-extrabold sm:text-3xl">{t.carrier.publishTitle}</h1>
        <p className="mt-1 text-ink-soft">{t.carrier.publishLead}</p>
        {!sub && (
          <p className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-warn-50 p-4 font-semibold text-warn">
            <AlertTriangle className="size-5" aria-hidden />
            {t.carrier.needSub}
            <Link href="/espace/abonnement" className="btn btn-primary btn-sm">{t.carrier.planChoose}</Link>
          </p>
        )}
        {profile?.verification !== "VERIFIED" && (
          <p className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-warn-50 p-4 font-semibold text-warn">
            <AlertTriangle className="size-5" aria-hidden />
            {t.carrier.needVerify}
            <Link href="/espace/profil" className="btn btn-ghost btn-sm">{t.space.profile}</Link>
          </p>
        )}
        <PublishForm vehicle={profile?.vehicle ?? ""} />
      </section>

      <section aria-labelledby="mine">
        <h2 id="mine" className="text-xl font-extrabold">{t.carrier.myTrips}</h2>
        {upcoming.length === 0 && <p className="mt-3 text-ink-soft">{t.carrier.noTrips}</p>}
        <ul className="mt-4 grid gap-3">
          {upcoming.map((x) => (
            <li key={x.id} className="rounded-[1.5rem] border border-line bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-lg font-extrabold">{cityName(x.from_city, locale)} <span className="text-orange" aria-hidden>{locale === "ar" ? "←" : "→"}</span> {cityName(x.to_city, locale)}</p>
                  <p className="text-sm capitalize text-ink-soft">{formatDate(x.depart_at, locale)} {formatTime(x.depart_at, locale)} — {formatDate(x.arrive_at, locale)} {formatTime(x.arrive_at, locale)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {x.pending > 0 && <Link href="/espace/demandes" className="chip bg-orange text-night">{fmt(t.carrier.pendingN, { n: x.pending })}</Link>}
                  <span className="chip bg-cream">{fmt(t.carrier.booked, { n: x.bookings })}</span>
                  <span className={`chip ${STATUS_STYLE[x.status]}`}>{x.status === "OPEN" ? t.results.left.replace("{kg}", String(Math.round(x.remaining_kg))) : x.status}</span>
                </div>
              </div>
              <details className="mt-3">
                <summary className="inline-flex rounded-full text-sm font-bold text-royal">{t.carrier.edit}</summary>
                <ActionForm action={updateTripAction} okText={t.profile.saved} className="mt-3 grid items-end gap-3 sm:grid-cols-[1fr_1fr_2fr_auto]">
                  <input type="hidden" name="id" value={x.id} />
                  <label className="field"><span className="label">{t.carrier.pricePerKg}</span><input name="pricePerKg" type="number" step="0.5" min="0.5" defaultValue={x.price_per_kg / 100} className="input num" /></label>
                  <label className="field"><span className="label">{t.carrier.minPrice}</span><input name="minPrice" type="number" step="1" min="0" defaultValue={x.min_price / 100} className="input num" /></label>
                  <label className="field"><span className="label">{t.carrier.notes}</span><input name="notes" defaultValue={x.notes ?? ""} className="input" /></label>
                  <SubmitButton className="btn btn-royal">{t.carrier.save}</SubmitButton>
                </ActionForm>
                <ActionForm action={cancelTripAction} confirm={`${t.carrier.cancelTrip} ?`} className="mt-3">
                  <input type="hidden" name="id" value={x.id} />
                  <SubmitButton className="btn btn-danger btn-sm">{t.carrier.cancelTrip}</SubmitButton>
                </ActionForm>
              </details>
              <p className="mt-2 text-sm text-ink-soft">{formatMAD(x.price_per_kg, locale)}/kg · min {formatMAD(x.min_price, locale)}</p>
            </li>
          ))}
        </ul>
      </section>

      {past.length > 0 && (
        <section aria-labelledby="pastt">
          <h2 id="pastt" className="text-lg font-extrabold">{t.space.history}</h2>
          <ul className="mt-3 grid gap-2">
            {past.map((x) => (
              <li key={x.id} className="flex flex-wrap justify-between gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-sm">
                <span className="font-bold">{cityName(x.from_city, locale)} → {cityName(x.to_city, locale)}</span>
                <span className="capitalize text-ink-soft">{formatDate(x.depart_at, locale)}</span>
                <span className="chip bg-cream">{fmt(t.carrier.booked, { n: x.bookings })}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
