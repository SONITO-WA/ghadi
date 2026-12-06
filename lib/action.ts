import { isAppError } from "@/lib/errors";

/** État renvoyé par les Server Actions : `error` est un code traduit côté client (t.errors[code]). */
export type ActionState = { error?: string; ok?: string; at?: number; data?: Record<string, unknown> } | null;

export async function guard(fn: () => unknown | Promise<unknown>, okKey = "ok"): Promise<ActionState> {
  try {
    const out = await fn();
    return { ok: okKey, at: Date.now(), data: out && typeof out === "object" ? (out as Record<string, unknown>) : undefined };
  } catch (e) {
    // Les redirections / notFound de Next.js doivent remonter.
    if (e && typeof e === "object" && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_")) throw e;
    if (isAppError(e)) return { error: e.code, at: Date.now() };
    if (e instanceof Error && e.message === "INVALID_FILE") return { error: "INVALID_FILE", at: Date.now() };
    console.error(e);
    return { error: "UNKNOWN", at: Date.now() };
  }
}

export const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export const num = (f: FormData, k: string) => Number(String(f.get(k) ?? "").replace(",", "."));
