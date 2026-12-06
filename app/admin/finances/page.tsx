import { getT } from "@/lib/i18n";
import { formatDate } from "@/lib/i18n/fmt";
import { getDb } from "@/lib/db/server";
import { pendingFinance } from "@/lib/services/admin";
import { formatMAD } from "@/lib/money";
import { ActionForm } from "@/components/ActionForm";
import { SubmitButton } from "@/components/ui";
import { topupDecisionAction, transferDecisionAction, withdrawalDecisionAction } from "../actions";
import { pendingTransfers } from "@/lib/services/wallet";

export const metadata = { title: "Finances" };

export default async function Finance() {
  const { t, locale } = await getT();
  const f = pendingFinance(getDb());
  const transfers = pendingTransfers(getDb());
  return (
    <div className="grid gap-8">
      <h1 className="text-3xl font-extrabold">{t.admin.finance}</h1>

      <section aria-labelledby="tr">
        <h2 id="tr" className="text-lg font-extrabold">{t.transfer.toCheck}</h2>
        {transfers.length === 0 ? <p className="mt-2 text-ink-soft">{t.admin.nothing}</p> : (
          <ul className="mt-3 grid gap-2">
            {transfers.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
                <span className="min-w-0">
                  <span className="block font-extrabold num" dir="ltr">{x.reference}</span>
                  <span className="block text-sm text-ink-soft">{x.name} · {t.wallet[x.channel as "BANK_TRANSFER"] ?? x.channel} · {x.purpose === "BOOKING" ? t.shipment.parcel : t.space.subscription}</span>
                  {x.proof && <a href={`/api/uploads/${x.proof}`} target="_blank" rel="noopener" className="text-sm font-bold text-royal underline">{t.transfer.viewProof}</a>}
                </span>
                <span className="text-lg font-extrabold num">{formatMAD(x.amount, locale)}</span>
                <span className="flex gap-2">
                  <ActionForm action={transferDecisionAction}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="d" value="approve" /><SubmitButton className="btn btn-primary btn-sm">{t.admin.approve}</SubmitButton></ActionForm>
                  <ActionForm action={transferDecisionAction}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="d" value="reject" /><SubmitButton className="btn btn-ghost btn-sm">{t.admin.reject}</SubmitButton></ActionForm>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="tu">
        <h2 id="tu" className="text-lg font-extrabold">{t.admin.topups}</h2>
        {f.topups.length === 0 ? <p className="mt-2 text-ink-soft">{t.admin.nothing}</p> : (
          <ul className="mt-3 grid gap-2">
            {f.topups.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
                <span><span className="font-extrabold num" dir="ltr">{x.reference}</span> <span className="text-ink-soft">— {x.name} · {t.wallet[x.channel as "BANK_TRANSFER"]} · {formatDate(x.created_at, locale)}</span></span>
                <span className="text-lg font-extrabold num">{formatMAD(x.amount, locale)}</span>
                <span className="flex gap-2">
                  <ActionForm action={topupDecisionAction}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="d" value="approve" /><SubmitButton className="btn btn-primary btn-sm">{t.admin.approve}</SubmitButton></ActionForm>
                  <ActionForm action={topupDecisionAction}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="d" value="reject" /><SubmitButton className="btn btn-ghost btn-sm">{t.admin.reject}</SubmitButton></ActionForm>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="wd">
        <h2 id="wd" className="text-lg font-extrabold">{t.admin.withdrawals}</h2>
        {f.withdrawals.length === 0 ? <p className="mt-2 text-ink-soft">{t.admin.nothing}</p> : (
          <ul className="mt-3 grid gap-2">
            {f.withdrawals.map((x) => (
              <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white p-4">
                <span className="min-w-0">
                  <span className="block font-extrabold">{x.name}{x.booking_ref && <span className="ms-2 chip bg-ok-50 text-ok">{t.admin.autoPayout} {x.booking_ref}</span>}</span>
                  <span className="block text-sm text-ink-soft num" dir="ltr">RIB {x.rib}</span>
                </span>
                <span className="text-lg font-extrabold num">{formatMAD(x.amount, locale)}</span>
                <span className="flex gap-2">
                  <ActionForm action={withdrawalDecisionAction}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="d" value="paid" /><SubmitButton className="btn btn-primary btn-sm">{t.admin.markPaid}</SubmitButton></ActionForm>
                  <ActionForm action={withdrawalDecisionAction}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="d" value="reject" /><SubmitButton className="btn btn-ghost btn-sm">{t.admin.reject}</SubmitButton></ActionForm>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="subs">
        <h2 id="subs" className="text-lg font-extrabold">{t.admin.subscriptions}</h2>
        <div className="mt-3 overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full text-sm">
            <tbody>
              {f.subscriptions.map((s) => (
                <tr key={s.id} className="border-t border-line/70 first:border-0">
                  <td className="px-4 py-2.5 font-bold">{s.name}</td>
                  <td className="px-4 py-2.5">{s.plan_name}</td>
                  <td className="px-4 py-2.5 num">{formatMAD(s.price, locale)}</td>
                  <td className="px-4 py-2.5 capitalize">{formatDate(s.ends_at, locale)}</td>
                  <td className="px-4 py-2.5"><span className="chip bg-cream">{s.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
