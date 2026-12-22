"use client";

import { useEffect, useState } from "react";
import { LocationPicker, type SelectedPlace } from "@/components/ui/location-picker";
import { Button } from "@/components/ui";
import { api } from "@/lib/api/client";
import { Save } from "lucide-react";
import { toast } from "sonner";

export function RestaurantLocationSettings() {
  const [place, setPlace] = useState<SelectedPlace | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    api.get<{ data: SelectedPlace }>("/kitchen/location").then(response => setPlace(response.data)).catch(() => setError(true)).finally(() => setLoading(false));
  }, []);
  return <section className="space-y-4 border-b pb-6">
    <h3 className="font-semibold">Restaurant Location</h3>
    {loading ? <p>Loading location...</p> : error ? <p role="alert">Unable to load restaurant location. Refresh to retry.</p> : <>
      <LocationPicker latitude={place?.latitude ?? undefined} longitude={place?.longitude ?? undefined} address={place?.address} onSelect={setPlace} />
      <Button disabled={!place || !place.city || saving} icon={<Save size={16} />} onClick={async () => {
        if (!place) return;
        setSaving(true);
        try { await api.put("/kitchen/location", place); toast.success("Restaurant location updated"); }
        catch { toast.error("Unable to save location"); }
        finally { setSaving(false); }
      }}>Save Location</Button>
    </>}
  </section>;
}

type RestaurantHours = { openingTime: string; closingTime: string; isOpen: boolean };

export function RestaurantHoursSettings() {
  const [hours, setHours] = useState<RestaurantHours | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get<{ data: RestaurantHours }>("/kitchen/hours")
      .then(response => setHours({
        openingTime: response.data.openingTime ?? "09:00",
        closingTime: response.data.closingTime ?? "22:00",
        isOpen: response.data.isOpen,
      }))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  return <section className="space-y-4 border-b pb-6">
    <h3 className="font-semibold">Opening Hours</h3>
    {loading ? <p>Loading hours...</p> : error || !hours ? <p role="alert">Unable to load opening hours. Refresh to retry.</p> : <>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={hours.isOpen}
          onChange={(e) => setHours({ ...hours, isOpen: e.target.checked })}
        />
        Accepting orders (uncheck to close immediately, overriding hours below)
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <label className="flex flex-col text-sm gap-1">
          Opens at
          <input
            type="time"
            value={hours.openingTime}
            onChange={(e) => setHours({ ...hours, openingTime: e.target.value })}
            className="w-full border rounded-lg px-3 py-2"
          />
        </label>
        <label className="flex flex-col text-sm gap-1">
          Closes at
          <input
            type="time"
            value={hours.closingTime}
            onChange={(e) => setHours({ ...hours, closingTime: e.target.value })}
            className="w-full border rounded-lg px-3 py-2"
          />
        </label>
      </div>
      <Button disabled={saving} icon={<Save size={16} />} onClick={async () => {
        setSaving(true);
        try { await api.put("/kitchen/hours", hours); toast.success("Opening hours updated"); }
        catch { toast.error("Unable to save opening hours"); }
        finally { setSaving(false); }
      }}>Save Hours</Button>
    </>}
  </section>;
}
