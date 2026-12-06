import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { getDb } from "@/lib/db/server";
import { all } from "@/lib/db";

export const dynamic = "force-dynamic";

/** Dernières notifications de l'utilisateur (interrogé toutes les 10 s par l'en-tête). */
export async function GET() {
  const u = await currentUser();
  if (!u) return NextResponse.json([], { status: 401 });
  const list = all(getDb(), "SELECT id, title, body, link, read, created_at FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 12", u.id);
  return NextResponse.json(list, { headers: { "Cache-Control": "no-store" } });
}
