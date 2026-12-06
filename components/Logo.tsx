import Image from "next/image";
import Link from "next/link";

/** Pictogramme officiel (brand-assets) + mot-symbole en texte vivant, lisible sur fond clair ou sombre. */
export function Logo({ tone = "dark", href = "/", size = 34 }: { tone?: "dark" | "light"; href?: string; size?: number }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 shrink-0 rounded-xl" aria-label="GhaDi">
      <Image src="/brand/ghadi-mark.png" alt="" width={528} height={363} priority style={{ width: Math.round(size * 1.45), height: size }} />
      <span className={`text-[1.55rem] font-extrabold leading-none tracking-tight ${tone === "dark" ? "text-royal" : "text-white"}`} dir="ltr">
        GhaDi
      </span>
    </Link>
  );
}
