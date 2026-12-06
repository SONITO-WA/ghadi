"use client";

import { useActionState, useState } from "react";
import { useT } from "@/components/I18nProvider";
import { FormMessage, SubmitButton } from "@/components/ui";
import { fmt } from "@/lib/i18n/fmt";
import { topupAction, withdrawAction } from "../actions";

export function WalletForms({ bank }: { bank: { rib: string; holder: string; configured: boolean } }) {
  const { t } = useT();
  const [channel, setChannel] = useState("MOBILE_BANKING");
  const [top, topRun] = useActionState(topupAction, null);
  const [wd, wdRun] = useActionState(withdrawAction, null);
  const ref = top?.data?.reference as string | undefined;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <form action={topRun} className="grid gap-4 rounded-[1.5rem] border border-line bg-white p-6">
        <h2 className="text-lg font-extrabold">{t.wallet.topup}</h2>
        <div className="grid grid-cols-2 gap-3">
          <label className="field"><span className="label">{t.wallet.amount}</span><input name="amount" type="number" min="10" max="50000" required defaultValue={200} className="input num" /></label>
          <label className="field"><span className="label">{t.wallet.channel}</span>
            <select name="channel" className="input" value={channel} onChange={(e) => setChannel(e.target.value)}>
              {(["MOBILE_BANKING", "BANK_TRANSFER", "MOBILE_MONEY", "CASH_AGENCY"] as const).map((c) => <option key={c} value={c}>{t.wallet[c]}</option>)}
            </select>
          </label>
        </div>
        <p className="rounded-xl bg-cream p-3 text-sm">
          <span className="block text-ink-soft">{t.transfer.holder} : <b className="text-ink">{bank.holder}</b></span>
          <span className="block text-ink-soft">{t.transfer.rib} : <b className="text-ink num" dir="ltr">{bank.rib}</b></span>
        </p>
        <label className="field"><span className="label">{t.wallet.receipt}</span><input name="receipt" type="file" required accept="image/jpeg,image/png,image/webp" className="input" /></label>
        {ref && <p role="status" className="rounded-xl bg-ok-50 px-4 py-3 text-sm font-semibold text-ok">{fmt(t.wallet.topupRef, { ref })}</p>}
        <FormMessage state={top?.error ? top : null} />
        <SubmitButton className="btn btn-primary justify-self-start">{t.wallet.topup}</SubmitButton>
      </form>
      <form action={wdRun} className="grid gap-4 rounded-[1.5rem] border border-line bg-white p-6">
        <h2 className="text-lg font-extrabold">{t.wallet.withdraw}</h2>
        <div className="grid grid-cols-[0.7fr_1.3fr] gap-3">
          <label className="field"><span className="label">{t.wallet.amount}</span><input name="amount" type="number" min="100" required defaultValue={100} className="input num" /></label>
          <label className="field"><span className="label">{t.wallet.rib}</span><input name="rib" required inputMode="numeric" placeholder="007 780 …" className="input num" dir="ltr" /></label>
        </div>
        <p className="hint">{t.wallet.withdrawMin}</p>
        <FormMessage state={wd} okText={t.wallet.withdrawn} />
        <SubmitButton className="btn btn-ghost justify-self-start">{t.wallet.withdraw}</SubmitButton>
      </form>
    </div>
  );
}
