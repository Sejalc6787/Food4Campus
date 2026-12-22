"use client";

import { useEffect, useState } from "react";
import { LocationPicker } from "@/components/ui/location-picker";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Badge, Input } from "@/components/ui";
import { Modal } from "@/components/ui/modal";
import { api } from "@/lib/api/client";
import { useTenant } from "@/lib/whitelabel";
import { toast } from "sonner";
import { MapPin, Plus, Edit2, Trash2, Save, ToggleLeft, ToggleRight, Navigation, Clock } from "lucide-react";

interface ServiceZone {
  id: string;
  name: string;
  city: string;
  isActive: boolean;
  centerLat: number;
  centerLng: number;
  radiusKm: number;
  deliveryFee: number;
  minOrderAmt: number;
  estimatedMin: number;
  restaurantCount: number;
}

const EMPTY_FORM = {
  name: "", city: "",
  centerLat: "", centerLng: "",
  radiusKm: "12",
  deliveryFee: "30",
  minOrderAmt: "0",
  estimatedMin: "30",
};

export default function GeoFencingPage() {
  const tenant = useTenant();
  const cs = tenant.locale.currencySymbol;
  const [zones, setZones] = useState<ServiceZone[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<ServiceZone | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => { loadZones(); }, []);

  const loadZones = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<{ data: ServiceZone[] }>("/admin/geo-fencing");
      setZones(res.data || []);
    } catch {
      setZones([]);
    } finally {
      setIsLoading(false);
    }
  };

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setShowModal(true); };

  const openEdit = (zone: ServiceZone) => {
    setEditing(zone);
    setForm({
      name: zone.name, city: zone.city,
      centerLat: String(zone.centerLat), centerLng: String(zone.centerLng),
      radiusKm: String(zone.radiusKm), deliveryFee: String(zone.deliveryFee),
      minOrderAmt: String(zone.minOrderAmt), estimatedMin: String(zone.estimatedMin),
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.city || !form.centerLat || !form.centerLng) {
      toast.error("Name, city, latitude and longitude are required");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name, city: form.city,
        centerLat: parseFloat(form.centerLat), centerLng: parseFloat(form.centerLng),
        radiusKm: parseFloat(form.radiusKm) || 12,
        deliveryFee: parseFloat(form.deliveryFee) || 0,
        minOrderAmt: parseFloat(form.minOrderAmt) || 0,
        estimatedMin: parseInt(form.estimatedMin) || 30,
      };
      if (editing) {
        await api.put(`/admin/geo-fencing/${editing.id}`, payload);
        toast.success("Zone updated");
      } else {
        await api.post("/admin/geo-fencing", payload);
        toast.success("Zone created");
      }
      setShowModal(false);
      loadZones();
    } catch {
      toast.error("Failed to save zone");
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (zone: ServiceZone) => {
    try {
      await api.patch(`/admin/geo-fencing/${zone.id}/status`, { isActive: !zone.isActive });
      toast.success(zone.isActive ? "Zone disabled" : "Zone enabled");
      loadZones();
    } catch { toast.error("Failed to update zone"); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this service zone?")) return;
    try {
      await api.delete(`/admin/geo-fencing/${id}`);
      toast.success("Zone deleted");
      loadZones();
    } catch { toast.error("Failed to delete zone"); }
  };

  const update = (key: keyof typeof EMPTY_FORM, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Browser location is not available");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        update("centerLat", position.coords.latitude.toFixed(6));
        update("centerLng", position.coords.longitude.toFixed(6));
        toast.success("Current coordinates added");
      },
      () => toast.error("Unable to read current location"),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Geo-Fencing" />
      <div className="p-6">
        <PageHeader
          title="Service Zone Management"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Geo-Fencing" }]}
          actions={<Button size="sm" icon={<Plus size={16} />} onClick={openCreate}>Add Zone</Button>}
        />

        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex gap-3">
          <Navigation size={18} className="text-blue-600 mt-0.5 shrink-0" />
          <div className="text-sm text-blue-800">
            <p className="font-semibold mb-0.5">How geo-fencing works</p>
            <p className="text-blue-700">Define delivery coverage areas by center point and radius. Restaurant-to-customer distance still controls live pricing: service within 12 km, {cs}30 up to 3 km, then {cs}10 per extra km.</p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-28 rounded-xl bg-border-light/40 animate-pulse" />)}</div>
        ) : zones.length === 0 ? (
          <div className="bg-surface-light rounded-xl border border-border-light p-12 text-center text-text-secondary">
            <MapPin size={40} className="mx-auto mb-3 opacity-40" />
            <p className="font-medium">No service zones yet</p>
            <p className="text-xs mt-1">Add zones to control where you deliver and set per-zone fees</p>
            <Button size="sm" className="mt-4" onClick={openCreate}>Create First Zone</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {zones.map((zone) => (
              <div key={zone.id} className={`bg-surface-light rounded-xl border p-5 transition-opacity ${zone.isActive ? "border-border-light" : "border-border-light opacity-60"}`}>
                <div className="flex items-start justify-between gap-4">
                  <div className="relative w-14 h-14 shrink-0 flex items-center justify-center">
                    <div className={`absolute inset-0 rounded-full border-2 ${zone.isActive ? "border-primary/30 bg-primary/5" : "border-border-light bg-bg-light"}`} />
                    <div className={`absolute inset-3 rounded-full border-2 ${zone.isActive ? "border-primary/50 bg-primary/10" : "border-border-light"}`} />
                    <MapPin size={16} className={`${zone.isActive ? "text-primary" : "text-text-secondary"} relative z-10`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <p className="font-bold text-sm">{zone.name}</p>
                      <Badge variant={zone.isActive ? "success" : "danger"}>{zone.isActive ? "Active" : "Disabled"}</Badge>
                    </div>
                    <p className="text-xs text-text-secondary mb-3">{zone.city} · {zone.name}</p>
                    <div className="flex flex-wrap gap-4 text-xs text-text-secondary">
                      <span className="flex items-center gap-1"><div className="w-3 h-3 rounded-full border-2 border-primary/50" />{zone.radiusKm} km radius</span>
                      <span className="flex items-center gap-1">{cs}{zone.deliveryFee} delivery fee</span>
                      <span className="flex items-center gap-1"><Clock size={11} />~{zone.estimatedMin} min</span>
                      {zone.minOrderAmt > 0 && <span>Min order: {cs}{zone.minOrderAmt}</span>}
                      <span>{zone.restaurantCount} restaurant{zone.restaurantCount !== 1 ? "s" : ""} in zone</span>
                    </div>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button variant="ghost" size="sm" onClick={() => toggleActive(zone)} title={zone.isActive ? "Disable" : "Enable"}>
                      {zone.isActive ? <ToggleRight size={18} className="text-primary" /> : <ToggleLeft size={18} />}
                    </Button>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(zone)}><Edit2 size={16} /></Button>
                    <Button variant="ghost" size="sm" onClick={() => handleDelete(zone.id)}><Trash2 size={16} className="text-red-500" /></Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editing ? "Edit Service Zone" : "Create Service Zone"}>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input label="Zone Name *" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="e.g. Downtown Core" />
            <Input label="City *" value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="e.g. Bangalore" />
          </div>
          <div className="bg-bg-light rounded-lg p-3 border border-border-light">
            <p className="text-xs font-semibold text-text-secondary mb-2 uppercase tracking-wide">Center Point</p>
            <Button variant="outline" size="sm" icon={<MapPin size={14} />} onClick={useCurrentLocation} className="mb-3">
              Use current location
            </Button>
            <LocationPicker latitude={form.centerLat ? Number(form.centerLat) : undefined} longitude={form.centerLng ? Number(form.centerLng) : undefined} address={[form.name, form.city].filter(Boolean).join(", ")} onSelect={place => setForm(prev => ({ ...prev, centerLat: String(place.latitude), centerLng: String(place.longitude), city: place.city, name: prev.name || place.address }))} />
          </div>
          <div className="bg-bg-light rounded-lg p-3 border border-border-light">
            <p className="text-xs font-semibold text-text-secondary mb-2 uppercase tracking-wide">Zone Config</p>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Radius (km)" type="number" step="0.5" min="0.5" value={form.radiusKm} onChange={(e) => update("radiusKm", e.target.value)} />
              <Input label={`Delivery Fee (${cs})`} type="number" min="0" value={form.deliveryFee} onChange={(e) => update("deliveryFee", e.target.value)} />
              <Input label={`Min Order (${cs})`} type="number" min="0" value={form.minOrderAmt} onChange={(e) => update("minOrderAmt", e.target.value)} />
              <Input label="Est. Delivery (min)" type="number" min="5" value={form.estimatedMin} onChange={(e) => update("estimatedMin", e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
            <Button icon={<Save size={16} />} onClick={handleSave} isLoading={saving}>{editing ? "Update Zone" : "Create Zone"}</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
