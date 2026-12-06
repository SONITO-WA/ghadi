import { getT } from "@/lib/i18n";
import { AuthShell } from "../AuthShell";
import { ResetForm } from "../forms";

export const metadata = { title: "Nouveau mot de passe" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  const { t } = await getT();
  return (
    <AuthShell title={t.auth.resetTitle}>
      {token ? <ResetForm token={token} /> : <p className="text-bad font-semibold">{t.errors.INVALID_TOKEN}</p>}
    </AuthShell>
  );
}
