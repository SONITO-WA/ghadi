import { Check, Landmark, Wallet } from "lucide-react";
import { all } from "@/lib/db";
import { TransferPanel } from "@/components/TransferPanel";
import type { Payment } from "@/lib/services/wallet";
import { requireUser } from "@/lib/session";
import { getT, fmt } from "@/lib/i18n";
import { formatDate } from "@/lib/i18n/fmt";
import { getDb } from "@/lib/db/server";
import { activeSubscription, listPlans, subscriptionHistory } from "@/lib/services/subscriptions";
import { balance } from "@/lib/services/ledger";
import { formatMAD } from "@/lib/money";
import { SubmitButton } from "@/components/ui";
import { subscribeAction } from "../actions";

export const metadata = { title: "Abonnement" };

export default async function SubscriptionPage({ searchParams }: { searchParams: Promise<{ error?: string; ok?: string }> }) {
  const { error, ok } = await searchParams;
  const u = await requireUser("CARRIER");
  const { t, locale } = await getT();
  const db = getDb();
  const active = activeSubscription(db, u.id);
  const plans = listPlans(db);
  const history = subscriptionHistory(db, u.id);
  const wallet = balance(db, u.id);
  const pendingTransfer = all<Payment>(db, "SELECT * FROM payments WHERE user_id = ? AND purpose = 'SUBSCRIPTION' AND status IN ('AWAITING','SUBMITTED','REJECTED') ORDER BY created_at DESC LIMIT 1", u.id)[0];

  return (
    <div className="grid gap-8">
      <h1 className="text-3xl font-extrabold">{t.carrier.planTitle}</h1>
      {error && <p role="alert" className="rounded-xl bg-bad-50 px-4 py-3 font-semibold text-bad">{(t.errors as Record<string, string>)[error] ?? t.errors.UNKNOWN}</p>}
      {ok && active && <p role="status" className="rounded-xl bg-ok-50 px-4 py-3 font-semibold text-ok">{fmt(t.carrier.planActive, { date: formatDate(active.ends_at, locale, { day: "numeric", month: "long", year: "numeric" }) })}</p>}

      <div className={`rounded-[1.5rem] p-6 ${active ? "bg-royal text-white" : "bg-warn-50 text-warn"}`}>
        <p className="text-sm font-bold opacity-80">{t.space.subscription}</p>
        <p className="mt-1 text-2xl font-extrabold">
          {active ? `${active.plan_name} — ${fmt(t.carrier.planActive, { date: formatDate(active.ends_at, locale, { day: "numeric", month: "long", year: "numeric" }) })}` : t.carrier.planNone}
        </p>
        {!active && <p className="mt-1">{t.carrier.needSub}</p>}
      </div>

      {pendingTransfer && <TransferPanel payment={pendingTransfer} />}

      <ul className="grid gap-4 md:grid-cols-2">
        {plans.map((p) => (
          <li key={p.code} className={`grid gap-4 rounded-[1.5rem] border-2 bg-white p-6 ${p.code === "PRO" ? "border-orange" : "border-line"}`}>
            <div>
              <h2 className="text-xl font-extrabold">{p.name}</h2>
              <p className="mt-2"><span className="text-4xl font-extrabold text-royal num">{formatMAD(p.price, locale)}</span> <span className="text-ink-soft">{t.carrier.planPerMonth}</span></p>
            </div>
            <ul className="grid gap-1.5 text-sm font-semibold">
              <li className="flex items-center gap-2"><Check className="size-4 text-ok" aria-hidden />{p.max_active_trips >= 999 ? t.carrier.planUnlimited : fmt(t.carrier.planTrips, { n: p.max_active_trips })}</li>
              <li className="flex items-center gap-2"><Check className="size-4 text-ok" aria-hidden />{t.carrierCta.p2}</li>
              <li className="flex items-center gap-2"><Check className="size-4 text-ok" aria-hidden />{t.carrierCta.p3}</li>
            </ul>
            <div className="mt-auto grid gap-2">
              <form action={subscribeAction}>
                <input type="hidden" name="plan" value={p.code} />
                <input type="hidden" name="method" value="TRANSFER" />
                <SubmitButton className="btn btn-primary btn-sm w-full"><Landmark className="size-4" aria-hidden />{t.carrier.planPayTransfer}</SubmitButton>
              </form>
              <form action={subscribeAction}>
                <input type="hidden" name="plan" value={p.code} />
                <input type="hidden" name="method" value="WALLET" />
                <SubmitButton className="btn btn-ghost btn-sm w-full" disabled={wallet < p.price}><Wallet className="size-4" aria-hidden />{t.carrier.planPayWallet}</SubmitButton>
              </form>
            </div>
          </li>
        ))}
      </ul>

      {history.length > 0 && (
        <section aria-labelledby="subh">
          <h2 id="subh" className="text-lg font-extrabold">{t.carrier.planHistory}</h2>
          <ul className="mt-3 grid gap-2">
            {history.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-2 rounded-2xl border border-line bg-white px-4 py-3 text-sm">
                <span className="font-bold">{s.plan_name}</span>
                <span className="text-ink-soft">{formatDate(s.starts_at, locale)} — {formatDate(s.ends_at, locale)}</span>
                <span className="num font-bold">{formatMAD(s.price, locale)}</span>
                <span className="chip bg-cream">{s.status}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
