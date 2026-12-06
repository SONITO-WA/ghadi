import { getT } from "@/lib/i18n";

/** Mise en page des écrans d'authentification : formulaire + bandeau de marque (route + slogan). */
export async function AuthShell({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) {
  const { t } = await getT();
  return (
    <div className="container-g grid gap-10 py-10 lg:grid-cols-[1fr_1fr] lg:py-16">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-3xl font-extrabold sm:text-4xl">{title}</h1>
        {lead && <p className="mt-2 text-ink-soft">{lead}</p>}
        <div className="mt-8">{children}</div>
      </div>
      <div className="relative hidden overflow-hidden rounded-[2rem] bg-night lg:block" aria-hidden>
        <svg viewBox="0 0 600 700" className="absolute inset-0 h-full w-full rtl:-scale-x-100" preserveAspectRatio="xMidYMid slice">
          <path d="M-50 640 C 150 600, 220 420, 330 380 S 520 200, 680 120" fill="none" stroke="#0D2552" strokeWidth="120" strokeLinecap="round" />
          <path d="M-50 640 C 150 600, 220 420, 330 380 S 520 200, 680 120" fill="none" stroke="#F47B20" strokeWidth="5" strokeDasharray="20 18" strokeLinecap="round" />
        </svg>
        <div className="relative flex h-full flex-col justify-between p-10">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/ghadi-mark.png" alt="" className="w-28" />
          <p className="text-4xl font-extrabold leading-tight" dir="ltr">
            <span className="text-white">{t.brand.slogan1}</span>
            <br />
            <span className="text-orange">{t.brand.slogan2}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
