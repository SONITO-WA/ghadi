import { WifiOff } from "lucide-react";
import { getT } from "@/lib/i18n";

export const metadata = { title: "Hors ligne" };

export default async function Offline() {
  const { t } = await getT();
  return (
    <div className="container-g grid min-h-[60vh] place-items-center py-16 text-center">
      <div className="max-w-md">
        <WifiOff className="mx-auto size-12 text-royal" aria-hidden />
        <h1 className="mt-4 text-3xl font-extrabold">{t.offline.title}</h1>
        <p className="mt-3 text-ink-soft">{t.offline.lead}</p>
        <a href="/" className="btn btn-primary mt-8">{t.offline.retry}</a>
      </div>
    </div>
  );
}
