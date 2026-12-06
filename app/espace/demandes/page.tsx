import { CalendarClock, Inbox, Phone, Wallet } from "lucide-react";
import { SummaryCards } from "@/components/SummaryCards";
import { requireUser } from "@/lib/session";
import { getT, fmt } from "@/lib/i18n";
import { formatDate, formatTime } from "@/lib/i18n/fmt";
import { getDb } from "@/lib/db/server";
import { carrierRequests } from "@/lib/services/bookings";
import { balance } from "@/lib/services/ledger";
import { cityName } from "@/lib/cities";
import { formatMAD } from "@/lib/money";
import { PaymentBadge, StatusBadge } from "@/components/StatusBadge";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/ui";
import { advanceAction, deliverAction, respondAction } from "../actions";

export const metadata = { title: "Demandes" };

export default async function Requests() {
  const u = await requireUser("CARRIER");
  const { t, locale } = await getT();
  const db = getDb();
  const list = carrierRequests(db, u.id);
  const prepaid = balance(db, u.id);
  const open = list.filter((b) => ["PENDING", "ACCEPTED", "PICKED_UP", "IN_TRANSIT"].includes(b.status));
  const nextDep = [...open].sort((a, b) => a.depart_at.localeCompare(b.depart_at))[0];
  const closed = list.filter((b) => !open.includes(b)).slice(0, 15);

  return (
    <div className="grid gap-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-extrabold">{t.carrier.requestsTitle}</h1>
      </div>
      <SummaryCards
        items={[
          { label: t.space.pendingReq, value: list.filter((b) => b.status === "PENDING").length, Icon: Inbox, tone: "orange" },
          { label: t.wallet.available, value: formatMAD(prepaid, locale), Icon: Wallet, tone: "ok" },
          { label: t.space.nextDeparture, value: nextDep ? `${formatDate(nextDep.depart_at, locale)} ${formatTime(nextDep.depart_at, locale)}` : t.space.none, Icon: CalendarClock },
        ]}
      />

      {open.length === 0 && (
        <div className="grid place-items-center rounded-[1.75rem] border border-dashed border-sand-300 bg-white px-6 py-16 text-center">
          <Inbox className="size-10 text-royal" aria-hidden />
          <p className="mt-3 max-w-sm text-ink-soft">{t.carrier.noRequests}</p>
        </div>
      )}

      <ul className="grid gap-4">
        {open.map((b) => (
          <li key={b.id} className="rounded-[1.5rem] border border-line bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-ink-soft num" dir="ltr">{b.reference}</p>
                <p className="text-lg font-extrabold">
                  {cityName(b.from_city, locale)} <span className="text-orange" aria-hidden>{locale === "ar" ? "←" : "→"}</span> {cityName(b.to_city, locale)}
                  <span className="ms-2 text-sm font-semibold capitalize text-ink-soft">{formatDate(b.depart_at, locale)} {formatTime(b.depart_at, locale)}</span>
                </p>
              </div>
              <StatusBadge status={b.status} t={t} />
            </div>
            <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-4">
              <div><dt className="text-ink-soft">{t.shipment.parcel}</dt><dd className="font-bold">{t.types[b.parcel_type as "SMALL"]} · <span className="num">{b.weight_kg} kg</span></dd>{b.description && <dd className="text-ink-soft">{b.description}</dd>}{b.pickup_address && <dd className="text-ink-soft"><b className="text-ink">A</b> {b.pickup_address}</dd>}{b.dropoff_address && <dd className="text-ink-soft"><b className="text-orange-700">B</b> {b.dropoff_address}</dd>}</div>
              <div><dt className="text-ink-soft">{t.shipment.recipient}</dt>
                {b.status === "PENDING" ? <dd className="font-bold">{b.recipient_name}</dd> : (
                  <dd className="font-bold">{b.recipient_name} <a className="inline-flex items-center gap-1 text-royal num" dir="ltr" href={`tel:${b.recipient_phone}`}><Phone className="size-3.5" aria-hidden />{b.recipient_phone}</a></dd>
                )}
              </div>
              <div><dt className="text-ink-soft">{t.shipment.payment}</dt><dd className="flex flex-wrap items-center gap-1.5 font-bold"><span className="num">{formatMAD(b.price, locale)}</span><PaymentBadge status={b.payment_status} t={t} /></dd></div>
              <div><dt className="text-ink-soft">{t.payment[b.payment_method]}</dt><dd className="font-bold">
                {b.payment_method === "CASH" ? fmt(t.carrier.cashToCollect, { amount: formatMAD(b.price, locale) }) : fmt(t.carrier.payout, { amount: formatMAD(b.price - b.commission, locale) })}
              </dd><dd className="text-ink-soft">{fmt(t.carrier.commission, { amount: formatMAD(b.commission, locale) })}</dd></div>
            </dl>
            {b.photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`/api/uploads/${b.photo}`} alt={t.shipment.parcel} className="mt-3 h-24 w-24 rounded-xl object-cover" />
            )}

            <div className="mt-5 flex flex-wrap items-start gap-2 border-t border-dashed border-sand-300 pt-4">
              {b.status === "PENDING" && (
                <>
                  <ActionForm action={respondAction} className="flex flex-wrap gap-2">
                    <input type="hidden" name="id" value={b.id} />
                    <input type="hidden" name="decision" value="accept" />
                    <SubmitButton className="btn btn-primary btn-sm">{t.carrier.accept}</SubmitButton>
                  </ActionForm>
                  <ActionForm action={respondAction}>
                    <input type="hidden" name="id" value={b.id} />
                    <input type="hidden" name="decision" value="refuse" />
                    <SubmitButton className="btn btn-ghost btn-sm">{t.carrier.refuse}</SubmitButton>
                  </ActionForm>
                </>
              )}
              {(b.status === "ACCEPTED" || b.status === "PICKED_UP") && (
                <ActionForm action={advanceAction}>
                  <input type="hidden" name="id" value={b.id} />
                  <SubmitButton className="btn btn-royal btn-sm">{b.status === "ACCEPTED" ? t.carrier.markPicked : t.carrier.markTransit}</SubmitButton>
                </ActionForm>
              )}
              {(b.status === "PICKED_UP" || b.status === "IN_TRANSIT") && (
                <ActionForm action={deliverAction} okText={t.carrier.delivered} className="flex flex-wrap items-end gap-2">
                  <input type="hidden" name="id" value={b.id} />
                  <label className="field">
                    <span className="label">{t.carrier.deliverTitle}</span>
                    <input name="code" required inputMode="numeric" pattern="\d{6}" maxLength={6} placeholder="••••••" aria-describedby={`dl-${b.id}`} className="input w-40 text-center text-xl font-extrabold tracking-[0.35em] num" dir="ltr" />
                    <span id={`dl-${b.id}`} className="hint">{t.carrier.deliverLead}</span>
                  </label>
                  <SubmitButton className="btn btn-primary btn-sm mb-6">{t.carrier.deliverSubmit}</SubmitButton>
                </ActionForm>
              )}
            </div>
          </li>
        ))}
      </ul>

      {closed.length > 0 && (
        <section aria-labelledby="hist">
          <h2 id="hist" className="text-lg font-extrabold">{t.space.history}</h2>
          <ul className="mt-3 grid gap-2">
            {closed.map((b) => (
              <li key={b.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-sm">
                <span className="font-bold">{cityName(b.from_city, locale)} → {cityName(b.to_city, locale)} <span className="font-normal text-ink-soft capitalize">{formatDate(b.depart_at, locale)}</span></span>
                <span className="flex items-center gap-3"><span className="num font-bold">{formatMAD(b.price, locale)}</span><StatusBadge status={b.status} t={t} /></span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
