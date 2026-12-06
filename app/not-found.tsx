import Link from "next/link";
import { getT } from "@/lib/i18n";

export default async function NotFound() {
  const { t } = await getT();
  return (
    <div className="container-g grid min-h-[60vh] place-items-center py-16 text-center">
      <div>
        <p className="text-7xl font-extrabold text-royal num">404</p>
        <p className="mt-3 text-xl font-bold">{t.errors.NOT_FOUND}</p>
        <Link href="/" className="btn btn-primary mt-8">{t.nav.home}</Link>
      </div>
    </div>
  );
}
