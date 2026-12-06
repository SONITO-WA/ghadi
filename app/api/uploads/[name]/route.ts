import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { getDb } from "@/lib/db/server";
import { one } from "@/lib/db";
import { readImage } from "@/lib/storage";

/**
 * Fichiers privés : la CIN et les reçus ne sont visibles que par leur propriétaire et l'admin ;
 * la photo d'un colis par l'expéditeur, son transporteur et l'admin.
 */
export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const u = await currentUser();
  if (!u) return new NextResponse(null, { status: 401 });
  const db = getDb();
  const allowed =
    u.role === "ADMIN" ||
    !!one(db, "SELECT 1 FROM bookings b JOIN trips t ON t.id = b.trip_id WHERE b.photo = ? AND (b.client_id = ? OR t.carrier_id = ?)", name, u.id, u.id) ||
    !!one(db, "SELECT 1 FROM carrier_profiles WHERE cin_document = ? AND user_id = ?", name, u.id) ||
    !!one(db, "SELECT 1 FROM topups WHERE receipt = ? AND user_id = ?", name, u.id) ||
    !!one(db, "SELECT 1 FROM payments WHERE proof = ? AND user_id = ?", name, u.id);
  if (!allowed) return new NextResponse(null, { status: 403 });
  const f = readImage(name);
  if (!f) return new NextResponse(null, { status: 404 });
  return new NextResponse(new Uint8Array(f.data), { headers: { "Content-Type": f.type, "Cache-Control": "private, max-age=3600" } });
}
