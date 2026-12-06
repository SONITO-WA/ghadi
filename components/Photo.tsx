import Image from "next/image";
import fs from "node:fs";
import path from "node:path";
import { PHOTOS, type PhotoKey } from "@/lib/photos";

/**
 * Photo réaliste : `public/images/<name>.(webp|jpg)` si vous en déposez une, sinon la photo Unsplash
 * de lib/photos.ts. Optimisée (AVIF/WebP, tailles adaptées), espace réservé pour éviter tout décalage.
 */
export function Photo({
  name,
  alt,
  className = "",
  priority = false,
  sizes = "(min-width: 1024px) 50vw, 100vw",
  children,
  position = "center",
}: {
  name: PhotoKey;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  children?: React.ReactNode;
  position?: string;
}) {
  const local = ["webp", "jpg", "jpeg", "png"].map((e) => `${name}.${e}`).find((f) => fs.existsSync(path.join(process.cwd(), "public", "images", f)));
  const src = local ? `/images/${local}` : PHOTOS[name].src;
  return (
    <div className={`relative overflow-hidden bg-sand ${className}`}>
      <Image src={src} alt={alt} fill sizes={sizes} priority={priority} className="object-cover" style={{ objectPosition: position }} />
      {children}
    </div>
  );
}
