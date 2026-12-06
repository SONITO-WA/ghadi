import { getT } from "@/lib/i18n";
import { AuthShell } from "../AuthShell";
import { ForgotForm } from "../forms";

export const metadata = { title: "Mot de passe oublié" };

export default async function ForgotPage() {
  const { t } = await getT();
  return (
    <AuthShell title={t.auth.forgotTitle} lead={t.auth.forgotLead}>
      <ForgotForm />
    </AuthShell>
  );
}
