"use client";
import { LocationPicker, resolvePlace } from "@/components/ui/location-picker";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Input, Select, ImageUpload } from "@/components/ui";
import { api } from "@/lib/api/client";
import { toast } from "sonner";
import { ArrowLeft, Save, Plus, Trash2, Clock, MapPin, Search as SearchIcon, Navigation } from "lucide-react";

async function geocodeAddress(address: string, city?: string, pincode?: string): Promise<{ lat: number; lng: number } | null> {
  const query = [address, city, pincode].filter(Boolean).join(", ");
  if (!query.trim()) return null;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`,
      { headers: { "User-Agent": "RestaulabAdmin/1.0" } }
    );
    const data = await res.json();
    if (data.length > 0) {
      return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
    }
  } catch { /* ignore */ }
  return null;
}

interface RestaurantForm {
  name: string;
  description: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  latitude: string;
  longitude: string;
  cuisineType: string;
  openingTime: string;
  closingTime: string;
  prepTime: string;
  minOrderValue: string;
  deliveryFee: string;
  deliveryRadius: string;
  commissionRate: string;
  ownerName: string;
  ownerEmail: string;
  ownerPhone: string;
  ownerPassword: string;
}

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function NewRestaurantPage() {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [form, setForm] = useState<RestaurantForm>({
    name: "", description: "", email: "", phone: "",
    address: "", city: "", state: "", pincode: "",
    latitude: "", longitude: "", cuisineType: "MULTI",
    openingTime: "", closingTime: "",
    prepTime: "", minOrderValue: "",
    deliveryFee: "", deliveryRadius: "", commissionRate: "",
    ownerName: "", ownerEmail: "", ownerPhone: "", ownerPassword: "",
  });
  const [operatingDays, setOperatingDays] = useState<string[]>(DAYS);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [isGeocoding, setIsGeocoding] = useState(false);

  const update = (key: keyof RestaurantForm, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Browser location is not available");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const place = await resolvePlace(position.coords.latitude, position.coords.longitude);
          setForm(prev => ({ ...prev, latitude: String(place.latitude), longitude: String(place.longitude), address: place.address, city: place.city, state: place.state, pincode: place.pincode }));
          toast.success("Restaurant location updated");
        } catch { toast.error("Unable to find address. Select location again."); }
      },
      () => toast.error("Unable to read current location"),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const detectFromAddress = async () => {
    setIsGeocoding(true);
    const result = await geocodeAddress(form.address, form.city, form.pincode);
    if (result) {
      update("latitude", result.lat.toFixed(6));
      update("longitude", result.lng.toFixed(6));
      toast.success("Coordinates detected from address");
    } else {
      toast.error("Could not detect coordinates. Try a more specific address.");
    }
    setIsGeocoding(false);
  };



  const toggleDay = (day: string) => {
    setOperatingDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.phone || !form.address) {
      toast.error("Name, phone, and address are required");
      return;
    }
    if (!form.latitude || !form.longitude) {
      toast.error("Use current location before onboarding restaurant");
      return;
    }
    if (!form.openingTime || !form.closingTime) {
      toast.error("Opening and closing time are required");
      return;
    }
    if (!form.prepTime || !form.minOrderValue || !form.deliveryFee || !form.deliveryRadius) {
      toast.error("Prep time, min order value, delivery fee, and delivery radius are required");
      return;
    }
    setIsSaving(true);
    try {
      await api.post("/admin/restaurants", {
        ...form,
        prepTime: parseInt(form.prepTime),
        minOrderValue: parseFloat(form.minOrderValue),
        deliveryFee: parseFloat(form.deliveryFee),
        deliveryRadius: parseFloat(form.deliveryRadius),
        commissionRate: form.commissionRate ? parseFloat(form.commissionRate) : undefined,
        ownerName: form.ownerName || undefined,
        ownerEmail: form.ownerEmail || undefined,
        ownerPhone: form.ownerPhone || form.phone,
        ownerPassword: form.ownerPassword || undefined,
        latitude: form.latitude ? parseFloat(form.latitude) : undefined,
        longitude: form.longitude ? parseFloat(form.longitude) : undefined,
        logoUrl: logoPreview || undefined,
        coverImageUrl: bannerPreview || undefined,
        operatingDays,
      });
      toast.success("Restaurant onboarded successfully!");
      router.push("/admin/restaurants");
    } catch {
      toast.error("Failed to create restaurant");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Onboard Restaurant" />
      <div className="p-6 max-w-3xl">
        <PageHeader
          title="Onboard New Restaurant"
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Restaurants", href: "/admin/restaurants" },
            { label: "New" },
          ]}
          actions={
            <Button variant="outline" size="sm" icon={<ArrowLeft size={16} />} onClick={() => router.push("/admin/restaurants")}>
              Back
            </Button>
          }
        />

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h2 className="font-bold text-base mb-4">Basic Information</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <Input label="Restaurant Name *" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="e.g. Spice Garden" />
              <Input label="Cuisine Type" value={form.cuisineType} onChange={(e) => update("cuisineType", e.target.value)} placeholder="e.g. Indian, Chinese" />
              <div className="md:col-span-2">
                <label className="text-sm font-medium text-text-primary block mb-1.5">Description</label>
                <textarea
                  value={form.description}
                  onChange={(e) => update("description", e.target.value)}
                  className="w-full rounded-lg border border-border-light px-3 py-2 text-sm min-h-[80px] focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                  placeholder="Brief description of the restaurant"
                />
              </div>
            </div>
          </section>

          {/* Contact */}
          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h2 className="font-bold text-base mb-4">Contact Details</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <Input label="Phone *" value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="+91 9876543210" />
              <Input label="Email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="contact@restaurant.com" type="email" />
            </div>
          </section>

          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h2 className="font-bold text-base mb-4">Owner Login</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <Input label="Owner Name" value={form.ownerName} onChange={(e) => update("ownerName", e.target.value)} placeholder="Outlet owner name" />
              <Input label="Owner Phone" value={form.ownerPhone} onChange={(e) => update("ownerPhone", e.target.value)} placeholder={form.phone || "+91 9876543210"} />
              <Input label="Owner Email" value={form.ownerEmail} onChange={(e) => update("ownerEmail", e.target.value)} placeholder="owner@restaurant.com" type="email" />
              <Input label="Temporary Password" value={form.ownerPassword} onChange={(e) => update("ownerPassword", e.target.value)} placeholder="Owner@123" type="password" />
            </div>
          </section>

          {/* Address */}
          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <div className="flex items-center justify-between gap-3 mb-4">
              <h2 className="font-bold text-base">Address</h2>
              <div className="flex gap-2">
                <Button type="button" variant="outline" size="sm" icon={<MapPin size={14} />} onClick={useCurrentLocation}>
                  Use current location
                </Button>
                <Button type="button" variant="outline" size="sm" icon={<SearchIcon size={14} />} onClick={detectFromAddress} isLoading={isGeocoding}>
                  Detect from Address
                </Button>
              </div>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Input label="Street Address *" value={form.address} onChange={(e) => update("address", e.target.value)} placeholder="Full street address" />
              </div>
              <Input label="City" value={form.city} onChange={(e) => update("city", e.target.value)} placeholder="City" />
              <Input label="State" value={form.state} onChange={(e) => update("state", e.target.value)} placeholder="State" />
              <Input label="Pincode" value={form.pincode} onChange={(e) => update("pincode", e.target.value)} placeholder="560001" />

              {/* Location coordinates */}
              <div className="md:col-span-2 rounded-xl border border-border-light bg-bg-light p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Navigation size={14} className="text-primary" />
                  <p className="text-sm font-semibold">Location Coordinates</p>
                </div>
                <LocationPicker latitude={form.latitude ? Number(form.latitude) : undefined} longitude={form.longitude ? Number(form.longitude) : undefined} address={form.address} onSelect={place => setForm(prev => ({ ...prev, latitude: String(place.latitude), longitude: String(place.longitude), address: place.address, city: place.city, state: place.state, pincode: place.pincode }))} />
                {form.latitude && form.longitude && (
                  <div className="mt-3 rounded-lg overflow-hidden border border-border-light">
                    <iframe
                      title="Restaurant Location Preview"
                      width="100%"
                      height="200"
                      style={{ border: 0 }}
                      loading="lazy"
                      src={`https://www.openstreetmap.org/export/embed.html?bbox=${parseFloat(form.longitude) - 0.01},${parseFloat(form.latitude) - 0.01},${parseFloat(form.longitude) + 0.01},${parseFloat(form.latitude) + 0.01}&layer=mapnik&marker=${form.latitude},${form.longitude}`}
                    />
                  </div>
                )}
                <p className="text-xs text-text-secondary mt-2">
                  {form.latitude && form.longitude
                    ? `${[form.address, form.city].filter(Boolean).join(", ") || "Restaurant location captured"} — used for delivery km calculation.`
                    : "Location is mandatory for order routing and delivery distance calculation. Use buttons above to capture."}
                </p>
              </div>
            </div>
          </section>

          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h2 className="font-bold text-base mb-4">Logo & Banner</h2>
            <div className="grid md:grid-cols-2 gap-6">
              <ImageUpload
                label="Logo"
                value={logoPreview || ""}
                onChange={(url) => setLogoPreview(url)}
                onClear={() => setLogoPreview(null)}
                hint="Square image recommended"
                previewHeight="h-32"
              />
              <ImageUpload
                label="Banner"
                value={bannerPreview || ""}
                onChange={(url) => setBannerPreview(url)}
                onClear={() => setBannerPreview(null)}
                hint="Wide image recommended (16:9)"
                previewHeight="h-32"
              />
            </div>
          </section>

          {/* Operating hours */}
          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h2 className="font-bold text-base mb-4 flex items-center gap-2"><Clock size={18} /> Operating Hours</h2>
            <div className="grid md:grid-cols-2 gap-4 mb-4">
              <Input label="Opening Time *" type="time" value={form.openingTime} onChange={(e) => update("openingTime", e.target.value)} />
              <Input label="Closing Time *" type="time" value={form.closingTime} onChange={(e) => update("closingTime", e.target.value)} />
            </div>
            <label className="text-sm font-medium text-text-primary mb-2 block">Operating Days</label>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => toggleDay(day)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                    operatingDays.includes(day)
                      ? "bg-primary text-white"
                      : "bg-bg-light text-text-secondary border border-border-light"
                  }`}
                >
                  {day.slice(0, 3)}
                </button>
              ))}
            </div>
          </section>

          {/* Business config */}
          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h2 className="font-bold text-base mb-4">Business Configuration</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <Input label="Avg Prep Time (min) *" type="number" value={form.prepTime} onChange={(e) => update("prepTime", e.target.value)} placeholder="e.g. 30" />
              <Input label="Min Order Value *" type="number" value={form.minOrderValue} onChange={(e) => update("minOrderValue", e.target.value)} placeholder="e.g. 100" />
              <Input label="Delivery Fee *" type="number" value={form.deliveryFee} onChange={(e) => update("deliveryFee", e.target.value)} placeholder="e.g. 30" />
              <Input label="Delivery Radius (km) *" type="number" value={form.deliveryRadius} onChange={(e) => update("deliveryRadius", e.target.value)} placeholder="e.g. 12" />
              <Input label="Commission Rate (%)" type="number" value={form.commissionRate} onChange={(e) => update("commissionRate", e.target.value)} placeholder="Optional" />
            </div>
          </section>

          {/* Actions */}
          <div className="flex justify-end gap-3">
            <Button variant="outline" type="button" onClick={() => router.push("/admin/restaurants")}>Cancel</Button>
            <Button type="submit" isLoading={isSaving} icon={<Save size={16} />}>Onboard Restaurant</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
