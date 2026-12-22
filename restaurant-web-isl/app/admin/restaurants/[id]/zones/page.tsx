"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Input, Badge } from "@/components/ui";
import { api } from "@/lib/api/client";
import { useTenant } from "@/lib/whitelabel";
import { toast } from "sonner";
import { ArrowLeft, Plus, Trash2, Save, MapPin } from "lucide-react";

interface Zone {
  id: string;
  name: string;
  deliveryFee: number;
  minOrderAmount: number;
  estimatedTime: string;
  isActive: boolean;
  coordinates?: Array<{ lat: number; lng: number }>;
}

export default function DeliveryZonesPage() {
  const params = useParams();
  const router = useRouter();
  const tenant = useTenant();
  const [zones, setZones] = useState<Zone[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingZone, setEditingZone] = useState<Zone | null>(null);
  const blankForm = { name: "", deliveryFee: "30", minOrderAmount: "100", estimatedTime: "30-45 min", isActive: true };
  const [form, setForm] = useState(blankForm);

  useEffect(() => {
    loadZones();
  }, [params.id]);

  const loadZones = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<any>(`/admin/restaurants/${params.id}/zones`);
      setZones(res.data || []);
    } catch {
      setZones([]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveZone = async () => {
    if (!form.name) { toast.error("Zone name is required"); return; }
    try {
      if (editingZone) {
        await api.put(`/admin/restaurants/${params.id}/zones/${editingZone.id}`, {
          ...form,
          deliveryFee: parseFloat(form.deliveryFee),
          minOrderAmount: parseFloat(form.minOrderAmount),
          isActive: form.isActive,
        });
        toast.success("Zone updated");
      } else {
        await api.post(`/admin/restaurants/${params.id}/zones`, {
          ...form,
          deliveryFee: parseFloat(form.deliveryFee),
          minOrderAmount: parseFloat(form.minOrderAmount),
          isActive: form.isActive,
        });
        toast.success("Zone created");
      }
      setShowForm(false);
      setEditingZone(null);
      setForm(blankForm);
      loadZones();
    } catch {
      toast.error("Failed to save zone");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this delivery zone?")) return;
    try {
      await api.delete(`/admin/restaurants/${params.id}/zones/${id}`);
      toast.success("Zone deleted");
      loadZones();
    } catch {
      toast.error("Failed to delete zone");
    }
  };

  const handleEdit = (zone: Zone) => {
    setEditingZone(zone);
    setForm({
      name: zone.name,
      deliveryFee: zone.deliveryFee.toString(),
      minOrderAmount: zone.minOrderAmount.toString(),
      estimatedTime: zone.estimatedTime,
      isActive: zone.isActive,
    });
    setShowForm(true);
  };

  const cs = tenant.locale.currencySymbol;

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Delivery Zones" />
      <div className="p-6 max-w-3xl">
        <PageHeader
          title="Delivery Zones"
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Restaurants", href: "/admin/restaurants" },
            { label: "Delivery Zones" },
          ]}
          actions={
            <div className="flex gap-2">
              <Button size="sm" icon={<Plus size={16} />} onClick={() => { setShowForm(true); setEditingZone(null); setForm(blankForm); }}>
                Add Zone
              </Button>
              <Button variant="outline" size="sm" icon={<ArrowLeft size={16} />} onClick={() => router.push(`/admin/restaurants/${params.id}`)}>Back</Button>
            </div>
          }
        />

        {/* Map placeholder */}
        <div className="bg-surface-light rounded-xl border border-border-light p-6 mb-6">
          <div className="h-64 bg-bg-light rounded-lg border-2 border-dashed border-border-light flex items-center justify-center">
            <div className="text-center text-text-secondary">
              <MapPin size={32} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm font-medium">Restaurant Delivery Coverage</p>
              <p className="text-xs">Saved zones define restaurant-specific fees, minimum orders, and ETAs.</p>
            </div>
          </div>
        </div>

        {/* Add/Edit form */}
        {showForm && (
          <div className="bg-surface-light rounded-xl border border-primary/30 p-6 mb-6">
            <h3 className="font-bold text-sm mb-4">{editingZone ? "Edit Zone" : "New Zone"}</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <Input label="Zone Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Zone A (0-3km)" />
              <Input label="Delivery Fee" type="number" value={form.deliveryFee} onChange={(e) => setForm({ ...form, deliveryFee: e.target.value })} />
              <Input label="Min Order Amount" type="number" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} />
              <Input label="Estimated Delivery Time" value={form.estimatedTime} onChange={(e) => setForm({ ...form, estimatedTime: e.target.value })} placeholder="30-45 min" />
              <label className="flex items-center gap-2 rounded-lg border border-border-light px-3 py-2.5 text-sm text-text-primary">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                Active zone
              </label>
            </div>
            <div className="flex justify-end gap-2 mt-4">
              <Button variant="outline" size="sm" onClick={() => { setShowForm(false); setEditingZone(null); }}>Cancel</Button>
              <Button size="sm" icon={<Save size={16} />} onClick={handleSaveZone}>{editingZone ? "Update" : "Create"}</Button>
            </div>
          </div>
        )}

        {/* Zones list */}
        <div className="space-y-3">
          {isLoading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-20 rounded-xl bg-border-light/40 animate-pulse" />
            ))
          ) : zones.length === 0 ? (
            <div className="bg-surface-light rounded-xl border border-border-light p-8 text-center text-text-secondary">
              <MapPin size={24} className="mx-auto mb-2 opacity-50" />
              <p className="text-sm font-medium">No delivery zones configured</p>
              <p className="text-xs">Add zones to define delivery areas and fees</p>
            </div>
          ) : (
            zones.map((zone) => (
              <div key={zone.id} className="bg-surface-light rounded-xl border border-border-light p-5 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <p className="text-sm font-semibold">{zone.name}</p>
                    <Badge variant={zone.isActive ? "success" : "danger"}>{zone.isActive ? "Active" : "Inactive"}</Badge>
                  </div>
                  <div className="flex gap-4 text-xs text-text-secondary">
                    <span>Fee: {cs}{zone.deliveryFee}</span>
                    <span>Min Order: {cs}{zone.minOrderAmount}</span>
                    <span>ETA: {zone.estimatedTime}</span>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => handleEdit(zone)}>Edit</Button>
                  <Button variant="danger" size="sm" icon={<Trash2 size={14} />} onClick={() => handleDelete(zone.id)} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
