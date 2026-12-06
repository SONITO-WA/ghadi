import { NextResponse, type NextRequest } from "next/server";
import { searchPlaces } from "@/lib/geo";
import { nearestCity } from "@/lib/cities";

export async function GET(req: NextRequest) {
  try {
    const places = await searchPlaces(req.nextUrl.searchParams.get("q") ?? "", req.nextUrl.searchParams.get("lang") ?? "fr");
    return NextResponse.json(places.map((p) => ({ ...p, city: nearestCity(p.lat, p.lng) })), { headers: { "Cache-Control": "public, max-age=3600" } });
  } catch {
    return NextResponse.json([], { status: 502 });
  }
}
