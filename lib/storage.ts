import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

/** Stockage local des photos (colis, CIN). Remplaçable par S3 / R2 en production. */
const DIR = path.join(process.cwd(), "data", "uploads");
const TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
const MAX = 5 * 1024 * 1024;

export async function saveImage(file: File | null | undefined, prefix: "parcel" | "cin" | "receipt" | "proof"): Promise<string | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = TYPES[file.type];
  if (!ext || file.size > MAX) throw new Error("INVALID_FILE");
  fs.mkdirSync(DIR, { recursive: true });
  const name = `${prefix}-${crypto.randomBytes(12).toString("hex")}.${ext}`;
  fs.writeFileSync(path.join(DIR, name), Buffer.from(await file.arrayBuffer()));
  return name;
}

export function readImage(name: string) {
  if (!/^(parcel|cin|receipt|proof)-[a-f0-9]{24}\.(jpg|png|webp)$/.test(name)) return null;
  const p = path.join(DIR, name);
  if (!fs.existsSync(p)) return null;
  const ext = name.split(".").pop()!;
  return { data: fs.readFileSync(p), type: ext === "jpg" ? "image/jpeg" : `image/${ext}` };
}
