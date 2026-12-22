import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const p = request.nextUrl.searchParams;
  const query = p.get("q")?.trim();
  const lat = Number(p.get("lat"));
  const lon = Number(p.get("lon"));
  const url = new URL(query ? "https://nominatim.openstreetmap.org/search" : "https://nominatim.openstreetmap.org/reverse");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  if (query) {
    if (query.length > 200) return NextResponse.json({ error: "Query too long" }, { status: 400 });
    url.searchParams.set("q", query);
    url.searchParams.set("limit", "1");
  } else {
    if (!p.has("lat") || !p.has("lon") || !Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return NextResponse.json({ error: "Invalid location" }, { status: 400 });
    url.searchParams.set("lat", String(lat));
    url.searchParams.set("lon", String(lon));
  }
  try {
    const response = await fetch(url, { headers: { "User-Agent": "DharfarLocation/1.0", "Accept-Language": "en" }, next: { revalidate: 86400 }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error("Lookup unavailable");
    const data = await response.json();
    if (!query && !data.display_name) throw new Error("Address not found");
    return NextResponse.json(data);
  } catch { return NextResponse.json({ error: "Lookup unavailable" }, { status: 502 }); }
}
