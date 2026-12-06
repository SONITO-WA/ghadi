import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db/server";
import { estimatePrice, searchTrips } from "@/lib/services/trips";

export const dynamic = "force-dynamic";

/** Trajets disponibles entre deux villes (utilisé par la carte interactive). */
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const kg = Number(sp.get("kg")) > 0 ? Number(sp.get("kg")) : 10;
  const trips = searchTrips(getDb(), { from: sp.get("from") ?? undefined, to: sp.get("to") ?? undefined, kg }).slice(0, 30);
  return NextResponse.json(
    trips.map((t) => ({
      id: t.id,
      from: t.from_city,
      to: t.to_city,
      departAt: t.depart_at,
      arriveAt: t.arrive_at,
      remainingKg: t.remaining_kg,
      price: estimatePrice(t, kg),
      company: t.company_name,
      rating: t.rating_avg,
      ratingCount: t.rating_count,
      vehicle: t.vehicle,
    })),
  );
}
