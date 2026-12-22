"use client";

import { useEffect, useRef, useState } from "react";
import type { Map as LeafletMap, CircleMarker } from "leaflet";
import "leaflet/dist/leaflet.css";
import { Check, Navigation, Search } from "lucide-react";

export interface SelectedPlace {
  latitude: number;
  longitude: number;
  address: string;
  city: string;
  state: string;
  pincode: string;
}

export async function resolvePlace(latitude: number, longitude: number): Promise<SelectedPlace> {
  const response = await fetch(`/api/location?lat=${latitude}&lon=${longitude}`);
  if (!response.ok) throw new Error("Address lookup failed. Please try again.");
  const data = await response.json();
  const a = data.address ?? {};
  return { latitude, longitude, address: data.display_name,
    city: a.city || a.town || a.village || a.county || "", state: a.state || "", pincode: a.postcode || "" };
}

function CoordinateInputs({ latitude, longitude, busy, onApply }: {
  latitude?: number;
  longitude?: number;
  busy: boolean;
  onApply: (latitude: number, longitude: number) => Promise<void>;
}) {
  const [lat, setLat] = useState(latitude == null ? "" : String(latitude));
  const [lng, setLng] = useState(longitude == null ? "" : String(longitude));
  const [error, setError] = useState("");

  function apply() {
    const parsedLat = Number(lat);
    const parsedLng = Number(lng);
    if (!lat.trim() || !lng.trim() || !Number.isFinite(parsedLat) || !Number.isFinite(parsedLng) || Math.abs(parsedLat) > 90 || Math.abs(parsedLng) > 180) {
      setError("Enter latitude between -90 and 90, and longitude between -180 and 180.");
      return;
    }
    setError("");
    void onApply(parsedLat, parsedLng);
  }

  return <div className="space-y-2">
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
      <label className="min-w-0 text-sm font-medium">Latitude
        <input type="number" step="any" min="-90" max="90" inputMode="decimal" disabled={busy} className="mt-1 w-full rounded border px-3 py-2 font-normal" value={lat} onChange={e => setLat(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); apply(); } }} />
      </label>
      <label className="min-w-0 text-sm font-medium">Longitude
        <input type="number" step="any" min="-180" max="180" inputMode="decimal" disabled={busy} className="mt-1 w-full rounded border px-3 py-2 font-normal" value={lng} onChange={e => setLng(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); apply(); } }} />
      </label>
      <button type="button" disabled={busy} onClick={apply} className="flex items-center justify-center gap-2 rounded border px-3 py-2 text-sm disabled:opacity-50"><Check size={18} />Apply Coordinates</button>
    </div>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
  </div>;
}

export function LocationPicker({ latitude, longitude, address, onSelect }: {
  latitude?: number;
  longitude?: number;
  address?: string;
  onSelect: (place: SelectedPlace) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const initialCenter = useRef<[number, number]>([latitude ?? 23.2599, longitude ?? 77.4126]);
  const map = useRef<LeafletMap | null>(null);
  const marker = useRef<CircleMarker | null>(null);
  const callback = useRef(onSelect);
  callback.current = onSelect;
  const request = useRef(0);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function select(lat: number, lng: number) {
    const id = ++request.current;
    setBusy(true);
    setError("");
    try {
      const place = await resolvePlace(lat, lng);
      if (id !== request.current) return;
      callback.current(place);
    } catch (e) {
      if (id === request.current) setError(e instanceof Error ? e.message : "Location unavailable");
    } finally {
      if (id === request.current) setBusy(false);
    }
  }
  const selectRef = useRef(select);
  selectRef.current = select;

  useEffect(() => {
    let disposed = false;
    void import("leaflet").then((L) => {
      if (disposed || !container.current) return;
      const center = initialCenter.current;
      map.current = L.map(container.current).setView(center, 14);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19,
      }).addTo(map.current);
      marker.current = L.circleMarker(center, { radius: 9, color: "#dc2626", fillOpacity: 0.85 }).addTo(map.current);
      map.current.on("click", (e) => void selectRef.current(e.latlng.lat, e.latlng.lng));
    });
    return () => { disposed = true; map.current?.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    if (latitude == null || longitude == null) return;
    map.current?.setView([latitude, longitude]);
    marker.current?.setLatLng([latitude, longitude]);
  }, [latitude, longitude]);

  async function search() {
    if (!query.trim()) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/location?q=${encodeURIComponent(query)}`);
      if (!response.ok) throw new Error("Search failed");
      const results = await response.json();
      if (!results.length) throw new Error("Place not found");
      await select(Number(results[0].lat), Number(results[0].lon));
    } catch (e) { setError(e instanceof Error ? e.message : "Search failed"); }
    finally { setBusy(false); }
  }

  return <div className="space-y-3">
    <CoordinateInputs key={`${latitude ?? ""}:${longitude ?? ""}`} latitude={latitude} longitude={longitude} busy={busy} onApply={select} />
    <div className="flex gap-2">
      <input aria-label="Search place" className="min-w-0 flex-1 border rounded px-3 py-2" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search address or place" onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); void search(); } }} />
      <button type="button" title="Search place" aria-label="Search place" disabled={busy} onClick={() => void search()} className="shrink-0 border rounded p-2"><Search size={20} /></button>
      <button type="button" title="Current location" aria-label="Current location" disabled={busy} className="shrink-0 border rounded p-2" onClick={() => {
        if (!navigator.geolocation) { setError("Location unavailable"); return; }
        navigator.geolocation.getCurrentPosition(p => void select(p.coords.latitude, p.coords.longitude), () => setError("Allow location access or select on map"), { enableHighAccuracy: true, timeout: 10000 });
      }}><Navigation size={20} /></button>
    </div>
    <div ref={container} className="relative z-0 h-56 sm:h-72 w-full rounded border" />
    <p className="text-sm break-words" aria-live="polite">{busy ? "Finding address..." : address || "Location not selected"}</p>
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
  </div>;
}
