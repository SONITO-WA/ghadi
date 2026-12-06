import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Phone } from "lucide-react";
import { requireUser } from "@/lib/session";
import { getT, fmt } from "@/lib/i18n";
import { formatDate, formatTime } from "@/lib/i18n/fmt";
import { getDb } from "@/lib/db/server";
import { events, getBooking } from "@/lib/services/bookings";
import { cityName } from "@/lib/cities";
import { formatMAD } from "@/lib/money";
import { PaymentBadge, StatusBadge } from "@/components/StatusBadge";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/ui";
import { cancelBookingAction, rateAction } from "../../actions";
import { TransferPanel } from "@/components/TransferPanel";
import { paymentFor } from "@/lib/services/wallet";
import { CodeCard, RatingInput } from "./parts";

const FLOW = ["PENDING", "ACCEPTED", "PICKED_UP", "IN_TRANSIT", "DELIVERED"] as const;

export default async function ShipmentPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ nouveau?: string }> }) {
  const { id } = await params;
  const { nouveau } = await searchParams;
  const u = await requireUser("CLIENT");
  const { t, locale } = await getT();
  const db = getDb();
  const b = getBooking(db, id);
  if (!b || b.client_id !== u.id) notFound();
  const evs = events(db, b.id);
  const at = (s: string) => evs.find((e) => e.status === s)?.at;
  const stopped = b.status === "CANCELLED" || b.status === "REFUSED";
  const reached = FLOW.indexOf(b.status as (typeof FLOW)[number]);

  return (
    <div className="grid gap-8">
      <Link href="/espace/envois" className="inline-flex items-center gap-2 text-sm font-bold text-ink-soft hover:text-ink">
        <ArrowLeft className="size-4 rtl:rotate-180" aria-hidden />
        {t.space.shipments}
      </Link>

      {nouveau && (
        <div className="rounded-[1.5rem] bg-ok-50 p-5 text-ok" role="status">
          <p className="text-lg font-extrabold">{t.book.successTitle}</p>
          <p>{t.book.successLead}</p>
        </div>
      )}

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-bold text-ink-soft num" dir="ltr">{b.reference}</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">
            {cityName(b.from_city, locale)} <span className="text-orange" aria-hidden>{locale === "ar" ? "←" : "→"}</span> {cityName(b.to_city, locale)}
          </h1>
          <p className="mt-1 capitalize text-ink-soft">{formatDate(b.depart_at, locale, { weekday: "long", day: "numeric", month: "long" })} · {formatTime(b.depart_at, locale)}</p>
        </div>
        <StatusBadge status={b.status} t={t} />
      </header>

      <div className="grid gap-6 xl:grid-cols-[1fr_22rem]">
        <div className="grid gap-6">
          {/* Suivi */}
          <section className="rounded-[1.5rem] border border-line bg-white p-6" aria-labelledby="tl">
            <h2 id="tl" className="font-extrabold">{t.shipment.timeline}</h2>
            {stopped ? (
              <p className="mt-4 font-semibold text-ink-soft">{t.status[b.status as "CANCELLED"]} — {at(b.status) && formatDate(at(b.status)!, locale)}</p>
            ) : (
              <ol className="mt-5 grid gap-0">
                {FLOW.map((s, i) => {
                  const done = i <= reached;
                  const current = i === reached;
                  return (
                    <li key={s} className="grid grid-cols-[auto_1fr] gap-4">
                      <span className="flex flex-col items-center" aria-hidden>
                        <span className={`grid size-7 place-items-center rounded-[0.55rem] ${done ? "bg-royal" : "border-2 border-line bg-white"} ${current ? "ring-4 ring-orange/30" : ""}`}>
                          {done && <span className="h-2.5 w-1.5 rounded-sm bg-orange" />}
                        </span>
                        {i < FLOW.length - 1 && <span className={`w-0.5 flex-1 min-h-6 ${i < reached ? "bg-royal" : "bg-line"}`} />}
                      </span>
                      <span className="pb-5">
                        <span className={`block font-bold ${done ? "" : "text-ink-soft"}`}>{t.status[s]}</span>
                        {at(s) && <span className="text-sm text-ink-soft capitalize">{formatDate(at(s)!, locale)} · {formatTime(at(s)!, locale)}</span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          {/* Détails */}
          <section className="grid gap-4 rounded-[1.5rem] border border-line bg-white p-6 sm:grid-cols-2">
            <div>
              <h3 className="text-sm font-bold text-ink-soft">{t.shipment.parcel}</h3>
              <p className="font-bold">{t.types[b.parcel_type as "SMALL"]} · <span className="num">{b.weight_kg} kg</span></p>
              {b.description && <p className="text-ink-soft">{b.description}</p>}
              {b.photo && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/uploads/${b.photo}`} alt={t.shipment.parcel} className="mt-3 h-28 w-28 rounded-xl object-cover" />
              )}
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink-soft">{t.shipment.recipient}</h3>
              <p className="font-bold">{b.recipient_name}</p>
              <p className="text-ink-soft num" dir="ltr">{b.recipient_phone}</p>
              {(b.pickup_address || b.dropoff_address) && (
                <p className="mt-2 text-sm text-ink-soft">
                  {b.pickup_address && <span className="block"><b className="text-ink">A</b> {b.pickup_address}</span>}
                  {b.dropoff_address && <span className="block"><b className="text-orange-700">B</b> {b.dropoff_address}</span>}
                </p>
              )}
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink-soft">{t.shipment.carrier}</h3>
              <p className="font-bold">{b.company_name}</p>
              {b.carrier_phone && ["ACCEPTED", "PICKED_UP", "IN_TRANSIT"].includes(b.status) && (
                <a href={`tel:${b.carrier_phone}`} className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-royal"><Phone className="size-4" aria-hidden />{t.shipment.call}</a>
              )}
            </div>
            <div>
              <h3 className="text-sm font-bold text-ink-soft">{t.shipment.payment}</h3>
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-extrabold num">{formatMAD(b.price, locale)}</span>
                <span className="text-ink-soft">{t.payment[b.payment_method]}</span>
                <PaymentBadge status={b.payment_status} t={t} />
              </p>
            </div>
          </section>

          {b.status === "DELIVERED" && !b.rated && (
            <section className="rounded-[1.5rem] border border-line bg-white p-6" aria-labelledby="rate">
              <h2 id="rate" className="text-lg font-extrabold">{t.shipment.rateTitle}</h2>
              <ActionForm action={rateAction} okText={t.shipment.rated} className="mt-4 grid gap-4">
                <input type="hidden" name="id" value={b.id} />
                <RatingInput />
                <div className="field">
                  <label htmlFor="comment" className="label">{t.shipment.rateComment}</label>
                  <textarea id="comment" name="comment" rows={3} maxLength={500} className="input" />
                </div>
                <SubmitButton className="btn btn-primary justify-self-start">{t.shipment.rateSubmit}</SubmitButton>
              </ActionForm>
            </section>
          )}
        </div>

        <aside className="grid content-start gap-4">
          {b.payment_method === "TRANSFER" && !stopped && paymentFor(db, "BOOKING", b.id) && <TransferPanel payment={paymentFor(db, "BOOKING", b.id)!} />}
          {!stopped && b.status !== "DELIVERED" && (
            <CodeCard code={b.delivery_code} shareText={fmt(t.shipment.shareText, { ref: b.reference, code: b.delivery_code })} phone={b.recipient_phone} />
          )}
          {(b.status === "PENDING" || b.status === "ACCEPTED") && (
            <ActionForm action={cancelBookingAction} okText={t.shipment.cancelled} confirm={t.shipment.cancelConfirm}>
              <input type="hidden" name="id" value={b.id} />
              <SubmitButton className="btn btn-danger w-full">{t.shipment.cancel}</SubmitButton>
            </ActionForm>
          )}
        </aside>
      </div>
    </div>
  );
}
