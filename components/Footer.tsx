import Link from "next/link";
import { getT } from "@/lib/i18n";
import { Logo } from "./Logo";

export async function Footer() {
  const { t } = await getT();
  return (
    <footer className="bg-night text-white/80 pb-[env(safe-area-inset-bottom)]">
      <div className="container-g grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="max-w-sm">
          <Logo tone="light" />
          <p className="mt-4 text-white/70">{t.footer.tagline}</p>
          <p className="mt-6 text-xl font-extrabold leading-tight" dir="ltr">
            <span className="text-white">{t.brand.slogan1}</span>
            <br />
            <span className="text-orange">{t.brand.slogan2}</span>
          </p>
        </div>
        <div>
          <p className="font-bold text-white">{t.footer.platform}</p>
          <ul className="mt-3 grid gap-2">
            <li><Link className="hover:text-orange" href="/trajets">{t.nav.search}</Link></li>
            <li><Link className="hover:text-orange" href="/inscription?role=CARRIER">{t.nav.publish}</Link></li>
            <li><Link className="hover:text-orange" href="/#comment">{t.nav.how}</Link></li>
          </ul>
        </div>
        <div>
          <p className="font-bold text-white">{t.footer.help}</p>
          <ul className="mt-3 grid gap-2">
            <li><Link className="hover:text-orange" href="/aide#conditions">{t.footer.terms}</Link></li>
            <li><Link className="hover:text-orange" href="/aide#confidentialite">{t.footer.privacy}</Link></li>
            <li><Link className="hover:text-orange" href="/aide#interdits">{t.footer.forbiddenItems}</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-g flex flex-col gap-2 py-5 text-sm text-white/60 md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} GhaDi. {t.footer.rights}</p>
          <p>{t.footer.law}</p>
        </div>
      </div>
    </footer>
  );
}
