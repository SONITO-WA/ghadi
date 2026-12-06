"use client";

import { useEffect, useState } from "react";
import { BellOff, BellRing, Loader2 } from "lucide-react";
import { useT } from "./I18nProvider";

const b64ToUint8 = (b64: string) => {
  const pad = "=".repeat((4 - (b64.length % 4)) % 4);
  const raw = atob((b64 + pad).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(raw, (c) => c.charCodeAt(0));
};

type State = "loading" | "unsupported" | "insecure" | "ios-install" | "denied" | "off" | "on";

/** Active / coupe les notifications push sur CET appareil (téléphone ou PC). */
export function PushToggle({ compact = false }: { compact?: boolean }) {
  const { t } = useT();
  const [state, setState] = useState<State>("loading");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (!window.isSecureContext) return setState("insecure");
      const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
      const standalone = matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone;
      if (!("serviceWorker" in navigator) || !("PushManager" in window)) return setState(ios && !standalone ? "ios-install" : "unsupported");
      if (Notification.permission === "denied") return setState("denied");
      const reg = await navigator.serviceWorker.ready;
      setState((await reg.pushManager.getSubscription()) ? "on" : "off");
    })().catch(() => setState("unsupported"));
  }, []);

  const enable = async () => {
    setBusy(true);
    try {
      const perm = await Notification.requestPermission();
      if (perm !== "granted") return setState(perm === "denied" ? "denied" : "off");
      const reg = await navigator.serviceWorker.ready;
      const { publicKey } = await (await fetch("/api/push")).json();
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToUint8(publicKey) });
      const r = await fetch("/api/push", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sub) });
      setState(r.ok ? "on" : "off");
    } catch {
      setState("off");
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await fetch("/api/push", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ endpoint: sub.endpoint }) });
        await sub.unsubscribe();
      }
      setState("off");
    } finally {
      setBusy(false);
    }
  };

  const msg: Record<State, string> = {
    loading: "",
    unsupported: t.push.unsupported,
    insecure: t.push.insecure,
    "ios-install": t.push.iosInstall,
    denied: t.push.denied,
    off: t.push.offLead,
    on: t.push.onLead,
  };
  if (state === "loading" || (compact && state !== "off" && state !== "ios-install")) return null;

  return (
    <div className={`liquid flex flex-wrap items-center gap-3 rounded-[1.4rem] p-4 ${compact ? "" : "sm:p-5"}`}>
      <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${state === "on" ? "bg-ok-50 text-ok" : "bg-orange/15 text-orange-700"}`}>
        {state === "on" ? <BellRing className="size-5" aria-hidden /> : <BellOff className="size-5" aria-hidden />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-extrabold">{state === "on" ? t.push.onTitle : t.push.offTitle}</p>
        <p className="text-sm text-ink-soft">{msg[state]}</p>
      </div>
      {state === "off" && (
        <button type="button" onClick={enable} disabled={busy} className="btn btn-primary btn-sm">
          {busy && <Loader2 className="size-4 animate-spin" aria-hidden />}
          {t.push.enable}
        </button>
      )}
      {state === "on" && (
        <button type="button" onClick={disable} disabled={busy} className="btn btn-ghost btn-sm">{t.push.disable}</button>
      )}
    </div>
  );
}
