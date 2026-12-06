import { redirect } from "next/navigation";
import { getT } from "@/lib/i18n";
import { requireUser } from "@/lib/session";
import { getDb } from "@/lib/db/server";
import { one } from "@/lib/db";
import { AuthShell } from "../AuthShell";
import { OtpForm } from "../forms";

export const metadata = { title: "Vérification" };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await requireUser();
  if (!user.phone || user.phone_verified) redirect(next || "/espace");
  const { t } = await getT();
  // Démo : sans passerelle SMS, on affiche le dernier code envoyé (jamais en production).
  let devCode: string | null = null;
  if (process.env.NODE_ENV !== "production") {
    const sms = one<{ body: string }>(getDb(), "SELECT body FROM outbox WHERE user_id = ? AND channel = 'SMS' ORDER BY id DESC LIMIT 1", user.id);
    devCode = sms?.body.match(/\b(\d{6})\b/)?.[1] ?? null;
  }
  return (
    <AuthShell title={t.auth.otpTitle}>
      <OtpForm next={next} phone={user.phone} devCode={devCode} />
    </AuthShell>
  );
}
