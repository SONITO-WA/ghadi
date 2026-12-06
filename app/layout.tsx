import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Cairo } from "next/font/google";
import "./globals.css";
import { getT } from "@/lib/i18n";
import { I18nProvider } from "@/components/I18nProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { PwaRegister } from "@/components/PwaRegister";

const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], weight: ["400", "500", "600", "700", "800"], variable: "--font-jakarta", display: "swap" });
// Cairo n'est pas préchargée : grâce à unicode-range, elle n'est téléchargée que si du texte arabe s'affiche.
const cairo = Cairo({ subsets: ["arabic"], weight: ["400", "600", "700", "800"], variable: "--font-cairo", display: "swap", preload: false });

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
    title: { default: t.meta.title, template: "%s · GhaDi" },
    description: t.meta.description,
    applicationName: "GhaDi",
    appleWebApp: { capable: true, title: "GhaDi", statusBarStyle: "default" },
    icons: { apple: "/icons/apple-touch-icon.png" },
    openGraph: { title: t.meta.title, description: t.meta.description, images: ["/brand/og.jpg"], locale: "fr_MA", type: "website" },
    formatDetection: { telephone: false },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FDF8F3" },
    { media: "(prefers-color-scheme: dark)", color: "#071A3E" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { t, locale, dir } = await getT();
  return (
    <html lang={locale === "ar" ? "ar-MA" : "fr-MA"} dir={dir} className={`${jakarta.variable} ${cairo.variable}`}>
      <body className="min-h-dvh flex flex-col">
        <I18nProvider t={t} locale={locale}>
          <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 btn btn-royal btn-sm">
            {locale === "ar" ? "انتقل إلى المحتوى" : "Aller au contenu"}
          </a>
          <Header />
          <main id="main" className="flex-1">
            {children}
          </main>
          <Footer />
          <PwaRegister />
        </I18nProvider>
      </body>
    </html>
  );
}
