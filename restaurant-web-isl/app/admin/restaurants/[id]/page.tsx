"use client";
import { LocationPicker, resolvePlace } from "@/components/ui/location-picker";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Badge, Input, StatCard, EmptyState, ImageUpload } from "@/components/ui";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api/client";
import { useTenant } from "@/lib/whitelabel";
import { toast } from "sonner";
import {
  ArrowLeft, Edit2, Save, X, MapPin, Phone, Mail, Star,
  ShoppingBag, TrendingUp, Users, Clock, Globe, ToggleLeft, ToggleRight,
  Navigation, Search as SearchIcon,
} from "lucide-react";

interface RestaurantDetail {
  id: string;
  name: string;
  slug: string;
  description?: string;
  address: string;
  city?: string;
  state?: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  phone: string;
  email?: string;
  cuisineType?: string;
  rating: number;
  totalOrders: number;
  totalRevenue: number;
  isActive: boolean;
  openingTime?: string;
  closingTime?: string;
  prepTime?: number;
  imageUrl?: string;
  bannerUrl?: string;
  createdAt: string;
  staff: Array<{ id: string; name: string; role: string; phone: string; isActive: boolean }>;
  recentOrders: Array<{ id: string; orderNumber: string; totalAmount: number; status: string; createdAt: string }>;
}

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

const statusBadge: Record<string, { label: string; variant: "warning" | "info" | "primary" | "success" | "danger" }> = {
  PENDING: { label: "Pending", variant: "warning" },
  CONFIRMED: { label: "Confirmed", variant: "info" },
  PREPARING: { label: "Preparing", variant: "primary" },
  READY: { label: "Ready", variant: "success" },
  DELIVERED: { label: "Delivered", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
};

export default function RestaurantDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tenant = useTenant();
  const [restaurant, setRestaurant] = useState<RestaurantDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<Partial<RestaurantDetail>>({});
  const [isGeolocating, setIsGeolocating] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);

  useEffect(() => {
    loadRestaurant();
  }, [params.id]);

  const loadRestaurant = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<any>(`/admin/restaurants/${params.id}`);
      setRestaurant(res.data);
      setEditForm(res.data);
    } catch {
      toast.error("Restaurant not found");
      router.push("/admin/restaurants");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      await api.put(`/admin/restaurants/${params.id}`, editForm);
      toast.success("Restaurant updated");
      setIsEditing(false);
      loadRestaurant();
    } catch {
      toast.error("Failed to update");
    }
  };

  const toggleStatus = async () => {
    if (!restaurant) return;
    try {
      const newStatus = restaurant.isActive ? "INACTIVE" : "ACTIVE";
      await api.patch(`/admin/restaurants/${restaurant.id}/status`, { status: newStatus });
      toast.success(restaurant.isActive ? "Restaurant deactivated" : "Restaurant activated");
      loadRestaurant();
    } catch {
      toast.error("Failed to update status");
    }
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Browser location not available");
      return;
    }
    setIsGeolocating(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const place = await resolvePlace(position.coords.latitude, position.coords.longitude);
          setEditForm(prev => ({ ...prev, ...place }));
          toast.success("Current location captured");
        } catch { toast.error("Unable to find address. Select location again."); }
        setIsGeolocating(false);
      },
      () => {
        toast.error("Unable to read current location");
        setIsGeolocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const detectFromAddress = async () => {
    setIsGeocoding(true);
    const result = await geocodeAddress(
      editForm.address || restaurant?.address || "",
      editForm.city || restaurant?.city,
      editForm.pincode || restaurant?.pincode,
    );
    if (result) {
      setEditForm((prev) => ({ ...prev, latitude: result.lat, longitude: result.lng }));
      toast.success("Coordinates detected from address");
    } else {
      toast.error("Could not detect coordinates from address. Try a more specific address.");
    }
    setIsGeocoding(false);
  };

  const cs = tenant.locale.currencySymbol;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg-light">
        <Header title="Restaurant Detail" />
        <div className="p-6 space-y-4">
          <div className="h-10 w-48 bg-border-light/40 rounded animate-pulse" />
          <div className="grid grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-border-light/40 animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!restaurant) return null;

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title={restaurant.name} />
      <div className="p-6">
        <PageHeader
          title={restaurant.name}
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Restaurants", href: "/admin/restaurants" },
            { label: restaurant.name },
          ]}
          actions={
            <div className="flex gap-2">
              {isEditing ? (
                <>
                  <Button variant="outline" size="sm" icon={<X size={16} />} onClick={() => setIsEditing(false)}>Cancel</Button>
                  <Button size="sm" icon={<Save size={16} />} onClick={handleSave}>Save</Button>
                </>
              ) : (
                <>
                  <Button variant="outline" size="sm" icon={<Edit2 size={16} />} onClick={() => setIsEditing(true)}>Edit</Button>
                  <Button
                    variant={restaurant.isActive ? "danger" : "primary"}
                    size="sm"
                    icon={restaurant.isActive ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                    onClick={toggleStatus}
                  >
                    {restaurant.isActive ? "Deactivate" : "Activate"}
                  </Button>
                  <Button variant="outline" size="sm" icon={<ArrowLeft size={16} />} onClick={() => router.push("/admin/restaurants")}>Back</Button>
                </>
              )}
            </div>
          }
        />

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard title="Total Orders" value={restaurant.totalOrders.toLocaleString()} icon={<ShoppingBag size={20} />} />
          <StatCard title="Revenue" value={`${cs}${(restaurant.totalRevenue || 0).toLocaleString()}`} icon={<TrendingUp size={20} />} />
          <StatCard title="Rating" value={restaurant.rating?.toFixed(1) || "N/A"} icon={<Star size={20} />} />
          <StatCard title="Avg Prep Time" value={restaurant.prepTime ? `${restaurant.prepTime} min` : "Not set"} icon={<Clock size={20} />} />
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Profile */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-surface-light rounded-xl border border-border-light p-6">
              <h2 className="font-bold text-base mb-4">Restaurant Profile</h2>
              {isEditing ? (
                <div className="grid md:grid-cols-2 gap-4">
                  <Input label="Name" value={editForm.name || ""} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                  <Input label="Phone" value={editForm.phone || ""} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                  <Input label="Email" value={editForm.email || ""} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} />
                  <Input label="Cuisine Type" value={editForm.cuisineType || ""} onChange={(e) => setEditForm({ ...editForm, cuisineType: e.target.value })} />
                  <div className="md:col-span-2">
                    <Input label="Address" value={editForm.address || ""} onChange={(e) => setEditForm({ ...editForm, address: e.target.value })} />
                  </div>
                  <Input label="City" value={editForm.city || ""} onChange={(e) => setEditForm({ ...editForm, city: e.target.value })} />
                  <Input label="Pincode" value={editForm.pincode || ""} onChange={(e) => setEditForm({ ...editForm, pincode: e.target.value })} />
                  <div className="md:col-span-2">
                    <label className="text-sm font-medium text-text-primary mb-1.5 block">Description</label>
                    <textarea
                      className="w-full rounded-lg border border-border-light px-3 py-2 text-sm min-h-[80px] focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                      value={editForm.description || ""}
                      onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                    />
                  </div>
                  <div className="md:col-span-2 grid md:grid-cols-2 gap-4">
                    <ImageUpload
                      label="Restaurant Logo"
                      value={editForm.imageUrl || ""}
                      onChange={(url) => setEditForm((prev) => ({ ...prev, imageUrl: url }))}
                      onClear={() => setEditForm((prev) => ({ ...prev, imageUrl: "" }))}
                      hint="Square image recommended"
                      previewHeight="h-32"
                    />
                    <ImageUpload
                      label="Restaurant Banner"
                      value={editForm.bannerUrl || ""}
                      onChange={(url) => setEditForm((prev) => ({ ...prev, bannerUrl: url }))}
                      onClear={() => setEditForm((prev) => ({ ...prev, bannerUrl: "" }))}
                      hint="Wide image recommended (16:9)"
                      previewHeight="h-32"
                    />
                  </div>

                  {/* Location Section */}
                  <div className="md:col-span-2 rounded-xl border border-border-light bg-bg-light p-4">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-sm font-semibold flex items-center gap-2"><Navigation size={14} className="text-primary" /> Location Coordinates</p>
                      <div className="flex gap-2">
                        <Button type="button" variant="outline" size="sm" icon={<MapPin size={14} />} onClick={useCurrentLocation} isLoading={isGeolocating}>
                          Current Location
                        </Button>
                        <Button type="button" variant="outline" size="sm" icon={<SearchIcon size={14} />} onClick={detectFromAddress} isLoading={isGeocoding}>
                          Detect from Address
                        </Button>
                      </div>
                    </div>
                    <LocationPicker latitude={editForm.latitude} longitude={editForm.longitude} address={editForm.address} onSelect={place => setEditForm(prev => ({ ...prev, ...place }))} />
                    {editForm.latitude && editForm.longitude && (
                      <div className="mt-3 rounded-lg overflow-hidden border border-border-light">
                        <iframe
                          title="Restaurant Location"
                          width="100%"
                          height="200"
                          style={{ border: 0 }}
                          loading="lazy"
                          src={`https://www.openstreetmap.org/export/embed.html?bbox=${editForm.longitude - 0.01},${editForm.latitude - 0.01},${editForm.longitude + 0.01},${editForm.latitude + 0.01}&layer=mapnik&marker=${editForm.latitude},${editForm.longitude}`}
                        />
                      </div>
                    )}
                    <p className="text-xs text-text-secondary mt-2">Coordinates used for delivery distance (km) calculation to customer.</p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  {restaurant.description && <p className="text-sm text-text-secondary">{restaurant.description}</p>}
                  <div className="grid md:grid-cols-2 gap-3 text-sm">
                    <div className="flex items-center gap-2"><MapPin size={14} className="text-text-secondary" />{restaurant.address}</div>
                    <div className="flex items-center gap-2"><Phone size={14} className="text-text-secondary" />{restaurant.phone}</div>
                    {restaurant.email && <div className="flex items-center gap-2"><Mail size={14} className="text-text-secondary" />{restaurant.email}</div>}
                    {restaurant.cuisineType && <div className="flex items-center gap-2"><Globe size={14} className="text-text-secondary" />{restaurant.cuisineType}</div>}
                    {restaurant.openingTime && (
                      <div className="flex items-center gap-2"><Clock size={14} className="text-text-secondary" />{restaurant.openingTime} - {restaurant.closingTime}</div>
                    )}
                  </div>

                  {/* Location coordinates display */}
                  {restaurant.latitude && restaurant.longitude ? (
                    <div className="rounded-xl border border-border-light bg-bg-light p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <Navigation size={14} className="text-primary" />
                        <span className="text-sm font-semibold">Location</span>
                        <span className="text-xs text-text-secondary ml-auto">{restaurant.address || "Restaurant location saved"}</span>
                      </div>
                      <div className="rounded-lg overflow-hidden border border-border-light">
                        <iframe
                          title="Restaurant Location"
                          width="100%"
                          height="180"
                          style={{ border: 0 }}
                          loading="lazy"
                          src={`https://www.openstreetmap.org/export/embed.html?bbox=${restaurant.longitude - 0.01},${restaurant.latitude - 0.01},${restaurant.longitude + 0.01},${restaurant.latitude + 0.01}&layer=mapnik&marker=${restaurant.latitude},${restaurant.longitude}`}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-warning bg-warning/5 p-3 flex items-center gap-2 text-sm text-warning">
                      <MapPin size={14} />
                      <span>Location coordinates not set. Edit restaurant to capture lat/lng for delivery distance calculation.</span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-2">
                    <Badge variant={restaurant.isActive ? "success" : "danger"}>
                      {restaurant.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <span className="text-xs text-text-secondary">Since {new Date(restaurant.createdAt).toLocaleDateString()}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Recent Orders */}
            <div className="bg-surface-light rounded-xl border border-border-light p-6">
              <h2 className="font-bold text-base mb-4">Recent Orders</h2>
              {restaurant.recentOrders && restaurant.recentOrders.length > 0 ? (
                <div className="space-y-2">
                  {restaurant.recentOrders.slice(0, 10).map((order) => {
                    const badge = statusBadge[order.status] || { label: order.status, variant: "info" as const };
                    return (
                      <div key={order.id} className="flex items-center justify-between py-2 border-b border-border-light last:border-0">
                        <div>
                          <p className="text-sm font-medium">#{order.orderNumber}</p>
                          <p className="text-xs text-text-secondary">{new Date(order.createdAt).toLocaleDateString()}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-medium">{cs}{order.totalAmount}</span>
                          <Badge variant={badge.variant}>{badge.label}</Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-text-secondary">No recent orders</p>
              )}
            </div>
          </div>

          {/* Sidebar - Staff */}
          <div className="space-y-4">
            <div className="bg-surface-light rounded-xl border border-border-light p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-base flex items-center gap-2"><Users size={18} /> Staff</h2>
                <Button variant="outline" size="sm" onClick={() => router.push("/admin/users/new")}>Add</Button>
              </div>
              {restaurant.staff && restaurant.staff.length > 0 ? (
                <div className="space-y-3">
                  {restaurant.staff.map((member) => (
                    <div key={member.id} className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                          {member.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-medium">{member.name}</p>
                          <p className="text-xs text-text-secondary capitalize">{member.role.replace("_", " ").toLowerCase()}</p>
                        </div>
                      </div>
                      <Badge variant={member.isActive ? "success" : "danger"} className="text-[10px]">
                        {member.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-text-secondary">No staff assigned</p>
              )}
            </div>

            {/* Quick actions */}
            <div className="bg-surface-light rounded-xl border border-border-light p-6">
              <h2 className="font-bold text-base mb-4">Quick Actions</h2>
              <div className="space-y-2">
                <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => router.push(`/admin/restaurants/${params.id}/zones`)}>
                  Manage Delivery Zones
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => router.push(`/admin/orders?restaurant=${params.id}`)}>
                  View All Orders
                </Button>
                <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => router.push(`/admin/reviews?restaurant=${params.id}`)}>
                  View Reviews
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
