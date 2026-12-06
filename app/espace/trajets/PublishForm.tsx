"use client";

import { useState } from "react";
import { useT } from "@/components/I18nProvider";
import { ActionForm } from "@/components/ActionForm";
import { CityPicker } from "@/components/CityPicker";
import { SubmitButton } from "@/components/ui";
import { PARCEL_TYPES } from "@/lib/cities";
import { publishTripAction } from "../actions";

const local = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

export function PublishForm({ vehicle }: { vehicle: string }) {
  const { t } = useT();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const tomorrow = new Date(Date.now() + 86400000);
  tomorrow.setHours(7, 0, 0, 0);
  const arrive = new Date(tomorrow.getTime() + 6 * 3600000);
  return (
    <ActionForm action={publishTripAction} okText={t.carrier.published} resetOnOk className="mt-6 grid gap-5">
      <div className="grid gap-1 rounded-2xl border border-line p-1.5 sm:grid-cols-2">
        <CityPicker name="fromCity" label={t.hero.from} value={from} onChange={setFrom} exclude={to} />
        <CityPicker name="toCity" label={t.hero.to} value={to} onChange={setTo} exclude={from} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field"><span className="label">{t.carrier.departAt}</span><input suppressHydrationWarning name="departAt" type="datetime-local" required defaultValue={local(tomorrow)} className="input" /></label>
        <label className="field"><span className="label">{t.carrier.arriveAt}</span><input suppressHydrationWarning name="arriveAt" type="datetime-local" required defaultValue={local(arrive)} className="input" /></label>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <label className="field"><span className="label">{t.carrier.capacity}</span><input name="capacityKg" type="number" min="1" required defaultValue={500} className="input num" /></label>
        <label className="field"><span className="label">{t.carrier.volume}</span><input name="volumeM3" type="number" min="0" step="0.5" defaultValue={4} className="input num" /></label>
        <label className="field"><span className="label">{t.carrier.pricePerKg}</span><input name="pricePerKg" type="number" min="0.5" step="0.5" required defaultValue={3} className="input num" /></label>
        <label className="field"><span className="label">{t.carrier.minPrice}</span><input name="minPrice" type="number" min="0" step="1" defaultValue={40} className="input num" /></label>
      </div>
      <fieldset>
        <legend className="label">{t.carrier.acceptedTypes}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {PARCEL_TYPES.map((p) => (
            <label key={p} className="chip min-h-10 cursor-pointer border border-line bg-white px-4 has-[:checked]:border-night has-[:checked]:bg-night has-[:checked]:text-white">
              <input type="checkbox" name="acceptedTypes" value={p} defaultChecked={p !== "FURNITURE"} className="sr-only" />
              {t.types[p]}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="field"><span className="label">{t.carrier.vehicle}</span><input name="vehicle" defaultValue={vehicle} className="input" /></label>
        <label className="field"><span className="label">{t.carrier.notes}</span><input name="notes" maxLength={200} className="input" /></label>
      </div>
      <SubmitButton className="btn btn-primary h-13 justify-self-start px-8">{t.carrier.submit}</SubmitButton>
    </ActionForm>
  );
}
