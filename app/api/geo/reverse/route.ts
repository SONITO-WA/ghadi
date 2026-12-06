import { NextResponse, type NextRequest } from "next/server";
import { reversePlace } from "@/lib/geo";
import { nearestCity } from "@/lib/cities";

export async function GET(req: NextRequest) {
  const lat = Number(req.nextUrl.searchParams.get("lat"));
  const lng = Number(req.nextUrl.searchParams.get("lng"));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return NextResponse.json(null, { status: 400 });
  const city = nearestCity(lat, lng);
  try {
    const p = await reversePlace(lat, lng, req.nextUrl.searchParams.get("lang") ?? "fr");
    return NextResponse.json({ ...(p ?? { label: city.city.fr, short: city.city.fr, lat, lng }), city });
  } catch {
    // Géocodage indisponible : on garde au moins la ville la plus proche.
    return NextResponse.json({ label: city.city.fr, short: city.city.fr, lat, lng, city });
  }
}
