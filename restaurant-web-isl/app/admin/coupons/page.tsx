"use client";

import { useCallback, useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Badge, Input } from "@/components/ui";
import { DataTable } from "@/components/ui/data-table";
import { Modal } from "@/components/ui/modal";
import { ConfirmDialog } from "@/components/ui/modal";
import { useAdminStore, type Coupon } from "@/lib/stores/admin-store";
import { useTenant } from "@/lib/whitelabel";
import { api } from "@/lib/api/client";
import { Plus, Edit2, Trash2, Search, Copy, Check } from "lucide-react";
import { format } from "date-fns";

interface OutletOption {
  id: string;
  name: string;
}

interface MenuItemOption {
  id: string;
  name: string;
  restaurantName?: string;
}

interface AdminMenuCategory {
  restaurant?: { name?: string };
  menuItems?: Array<{
    id: string;
    name: string;
    restaurant?: { name?: string };
  }>;
}

interface ApiListResponse<T> {
  data?: T;
}

type CouponFormData = Record<string, string | boolean | string[]>;

const getCouponRestaurantIds = (coupon?: Coupon | null): string[] => {
  const scope = coupon?.applicableCategories;
  if (Array.isArray(coupon?.applicableRestaurants)) return coupon.applicableRestaurants;
  if (scope && !Array.isArray(scope) && Array.isArray(scope.restaurantIds)) return scope.restaurantIds;
  return [];
};

const getCouponItemIds = (coupon?: Coupon | null): string[] =>
  Array.isArray(coupon?.applicableItems) ? coupon.applicableItems : [];

export default function AdminCouponsPage() {
  const tenant = useTenant();
  const { coupons, isLoading, fetchCoupons, createCoupon, updateCoupon, deleteCoupon } = useAdminStore();
  const [search, setSearch] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [outlets, setOutlets] = useState<OutletOption[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemOption[]>([]);

  const loadScopeOptions = useCallback(async () => {
    try {
      const [restaurantRes, menuRes] = await Promise.all([
        api.get<ApiListResponse<OutletOption[]> & { restaurants?: OutletOption[] }>("/admin/restaurants?limit=100"),
        api.get<ApiListResponse<{ categories?: AdminMenuCategory[] }>>("/admin/menu"),
      ]);
      const restaurantPayload = restaurantRes.data;
      const restaurantList: OutletOption[] = restaurantPayload ?? restaurantRes.restaurants ?? [];
      const categories = menuRes.data?.categories ?? [];
      const itemList = categories.flatMap((category) =>
        (category.menuItems ?? []).map((item) => ({
          id: item.id,
          name: item.name,
          restaurantName: item.restaurant?.name ?? category.restaurant?.name,
        }))
      );
      setOutlets(restaurantList.map((outlet) => ({ id: outlet.id, name: outlet.name })));
      setMenuItems(itemList);
    } catch {
      // Coupon creation still works without scope options.
    }
  }, []);

  useEffect(() => {
    fetchCoupons();
    const timer = window.setTimeout(() => {
      void loadScopeOptions();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [fetchCoupons, loadScopeOptions]);

  const filtered = coupons.filter((c) =>
    c.code.toLowerCase().includes(search.toLowerCase()) ||
    (c.description || "").toLowerCase().includes(search.toLowerCase())
  );

  const handleCopy = (code: string, id: string) => {
    navigator.clipboard.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSave = async (data: CouponFormData) => {
    const neverExpires = Boolean(data.neverExpires);
    const applicableRestaurants = Array.isArray(data.applicableRestaurants) ? data.applicableRestaurants : [];
    const applicableItems = Array.isArray(data.applicableItems) ? data.applicableItems : [];
    if (editingCoupon?.id) {
      // Update: only these fields are accepted by the backend
      const body: Partial<Coupon> = {
        isActive: data.isActive === "true",
        usageLimit: data.usageLimit ? parseInt(String(data.usageLimit), 10) : undefined,
        validUntil: (neverExpires || !data.validUntil) ? undefined : new Date(String(data.validUntil)).toISOString(),
        description: String(data.description || "") || undefined,
        applicableRestaurants,
        applicableItems,
      };
      await updateCoupon(editingCoupon.id, body);
    } else {
      // Validate required date fields
      if (!data.validFrom || (!neverExpires && !data.validUntil)) {
        alert('Please fill in "Valid From" and choose either "No expiry" or a "Valid Until" date.');
        return;
      }
      const fromDate = new Date(String(data.validFrom));
      const untilDate = neverExpires ? null : new Date(String(data.validUntil));
      if (isNaN(fromDate.getTime()) || (untilDate && isNaN(untilDate.getTime()))) {
        alert('Invalid date values. Please check the coupon validity fields.');
        return;
      }

      // Create: all required fields must be sent with correct names
      const body = {
        tenantId: tenant.tenantId,
        code: String(data.code),
        title: String(data.title || data.code), // title is required; fall back to code if empty
        type: data.discountType as "PERCENTAGE" | "FLAT",
        value: parseFloat(String(data.discountValue)) || 0,
        minOrderAmount: parseFloat(String(data.minOrderAmount)) || 0,
        maxDiscount: data.maxDiscount ? parseFloat(String(data.maxDiscount)) : undefined,
        usageLimit: data.usageLimit ? parseInt(String(data.usageLimit), 10) : undefined,
        perUserLimit: 1,
        validFrom: new Date(`${String(data.validFrom)}T00:00:00`).toISOString(),
        validUntil: neverExpires ? undefined : new Date(`${String(data.validUntil)}T23:59:59`).toISOString(),
        isFirstOrderOnly: false,
        description: String(data.description || "") || undefined,
        applicableRestaurants,
        applicableItems,
      };
      await createCoupon(body);
    }
    setIsModalOpen(false);
    setEditingCoupon(null);
  };

  const handleDelete = async () => {
    if (deleteId) {
      await deleteCoupon(deleteId);
      setDeleteId(null);
    }
  };

  const cs = tenant.locale.currencySymbol;

  const columns = [
    {
      key: "code" as const,
      header: "Code",
      sortable: true,
      render: (c: Coupon) => (
        <div className="flex items-center gap-2">
          <span className="font-mono font-bold text-sm bg-primary/10 text-primary px-2 py-0.5 rounded">{c.code}</span>
          <button
            onClick={() => handleCopy(c.code, c.id)}
            className="text-text-secondary hover:text-primary"
          >
            {copiedId === c.id ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
          </button>
        </div>
      ),
    },
    {
      key: "description" as const,
      header: "Description",
      render: (c: Coupon) => <span className="text-sm text-text-secondary">{c.description || ""}</span>,
    },
    {
      key: "discountType" as const,
      header: "Discount",
      render: (c: Coupon) => (
        <span className="text-sm font-semibold">
          {(c.discountType || c.type) === "PERCENTAGE" ? `${c.discountValue ?? c.value}%` : `${cs}${c.discountValue ?? c.value}`}
          {c.maxDiscount ? ` (max ${cs}${c.maxDiscount})` : ""}
        </span>
      ),
    },
    {
      key: "usageCount" as const,
      header: "Usage",
      render: (c: Coupon) => (
        <span className="text-sm">
          {c.usageCount ?? c.usedCount}{c.usageLimit ? `/${c.usageLimit}` : ""}
        </span>
      ),
    },
    {
      key: "validUntil" as const,
      header: "Expiry",
      sortable: true,
      render: (c: Coupon) => {
        const isExpired = c.validUntil ? new Date(c.validUntil) < new Date() : false;
        return (
          <span className={`text-xs ${isExpired ? "text-danger" : "text-text-secondary"}`}>
            {c.validUntil ? format(new Date(c.validUntil), "dd MMM yyyy") : "No expiry"}
          </span>
        );
      },
    },
    {
      key: "isActive" as const,
      header: "Status",
      render: (c: Coupon) => (
        <Badge variant={c.isActive ? "success" : "danger"}>
          {c.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "id" as const,
      header: "Actions",
      render: (c: Coupon) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => { setEditingCoupon(c); setIsModalOpen(true); }}
            className="text-primary hover:underline text-xs font-medium flex items-center gap-1"
          >
            <Edit2 size={14} />
          </button>
          <button
            onClick={() => setDeleteId(c.id)}
            className="text-danger hover:underline text-xs font-medium flex items-center gap-1"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Coupons" />
      <div className="p-6">
        <PageHeader
          title="Coupon Management"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Coupons" }]}
          actions={
            <Button
              size="sm"
              icon={<Plus size={16} />}
              onClick={() => {
                setEditingCoupon(null);
                setIsModalOpen(true);
              }}
            >
              Create Coupon
            </Button>
          }
        />

        <div className="relative max-w-sm mb-6">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            type="text"
            placeholder="Search coupons..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border-light focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none"
          />
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          isLoading={isLoading}
          emptyMessage="No coupons found"
        />
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => { setIsModalOpen(false); setEditingCoupon(null); }}
        title={editingCoupon ? "Edit Coupon" : "Create Coupon"}
      >
        <CouponForm
          coupon={editingCoupon}
          currencySymbol={cs}
          outlets={outlets}
          menuItems={menuItems}
          onSave={handleSave}
          onCancel={() => { setIsModalOpen(false); setEditingCoupon(null); }}
        />
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        onConfirm={handleDelete}
        title="Delete Coupon?"
        description="This coupon will be permanently removed."
        confirmText="Delete"
        variant="danger"
      />
    </div>
  );
}

function CouponForm({
  coupon,
  currencySymbol,
  outlets,
  menuItems,
  onSave,
  onCancel,
}: {
  coupon: Coupon | null;
  currencySymbol: string;
  outlets: OutletOption[];
  menuItems: MenuItemOption[];
  onSave: (data: CouponFormData) => void;
  onCancel: () => void;
}) {
  const initialOutletIds = getCouponRestaurantIds(coupon);
  const initialItemIds = getCouponItemIds(coupon);
  const [form, setForm] = useState({
    code: coupon?.code || "",
    description: coupon?.description || "",
    discountType: coupon?.discountType || coupon?.type || "PERCENTAGE",
    discountValue: String(coupon?.discountValue ?? coupon?.value ?? ""),
    minOrderAmount: String(coupon?.minOrderAmount || "0"),
    maxDiscount: String(coupon?.maxDiscount || ""),
    usageLimit: String(coupon?.usageLimit || ""),
    validFrom: coupon?.validFrom ? format(new Date(coupon.validFrom), "yyyy-MM-dd") : format(new Date(), "yyyy-MM-dd"),
    validUntil: coupon?.validUntil ? format(new Date(coupon.validUntil), "yyyy-MM-dd") : "",
    isActive: String(coupon?.isActive ?? true),
    neverExpires: !coupon?.validUntil,
    outletScope: initialOutletIds.length > 0 ? "SELECTED" : "ALL",
    itemScope: initialItemIds.length > 0 ? "SELECTED" : "ALL",
  });
  const [selectedOutletIds, setSelectedOutletIds] = useState<string[]>(initialOutletIds);
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>(initialItemIds);
  const toggleOutlet = (id: string) => {
    setSelectedOutletIds((prev) => prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]);
  };
  const toggleItem = (id: string) => {
    setSelectedItemIds((prev) => prev.includes(id) ? prev.filter((value) => value !== id) : [...prev, id]);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <Input label="Coupon Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="SAVE20" />
        <div>
          <label className="block text-sm font-medium mb-1">Discount Type</label>
          <select
            value={form.discountType}
            onChange={(e) => setForm({ ...form, discountType: e.target.value as "PERCENTAGE" | "FLAT" })}
            className="w-full px-3 py-2 text-sm rounded-lg border border-border-light focus:border-primary outline-none"
          >
            <option value="PERCENTAGE">Percentage</option>
            <option value="FLAT">Flat Amount</option>
          </select>
        </div>
      </div>
      <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Save 20% on your order" />
      <div className="grid grid-cols-2 gap-4">
        <Input label={form.discountType === "PERCENTAGE" ? "Discount (%)" : `Discount (${currencySymbol})`} type="number" value={form.discountValue} onChange={(e) => setForm({ ...form, discountValue: e.target.value })} />
        <Input label={`Min Order (${currencySymbol})`} type="number" value={form.minOrderAmount} onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        {form.discountType === "PERCENTAGE" && (
          <Input label={`Max Discount (${currencySymbol})`} type="number" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} />
        )}
        <Input label="Usage Limit" type="number" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} placeholder="Unlimited" />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-lg border border-border-light p-3 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Outlet scope</label>
            <select
              value={form.outletScope}
              onChange={(e) => {
                const scope = e.target.value;
                setForm({ ...form, outletScope: scope });
                if (scope === "ALL") setSelectedOutletIds([]);
              }}
              className="px-2 py-1 text-xs rounded-md border border-border-light focus:border-primary outline-none"
            >
              <option value="ALL">All outlets</option>
              <option value="SELECTED">Selected outlets</option>
            </select>
          </div>
          {form.outletScope === "SELECTED" && (
            <div className="max-h-32 overflow-y-auto space-y-1">
              {outlets.map((outlet) => (
                <label key={outlet.id} className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={selectedOutletIds.includes(outlet.id)} onChange={() => toggleOutlet(outlet.id)} />
                  <span className="truncate">{outlet.name}</span>
                </label>
              ))}
            </div>
          )}
        </div>
        <div className="rounded-lg border border-border-light p-3 space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium">Food item scope</label>
            <select
              value={form.itemScope}
              onChange={(e) => {
                const scope = e.target.value;
                setForm({ ...form, itemScope: scope });
                if (scope === "ALL") setSelectedItemIds([]);
              }}
              className="px-2 py-1 text-xs rounded-md border border-border-light focus:border-primary outline-none"
            >
              <option value="ALL">All items</option>
              <option value="SELECTED">Selected items</option>
            </select>
          </div>
          {form.itemScope === "SELECTED" && (
            <div className="max-h-32 overflow-y-auto space-y-1">
              {menuItems.map((item) => (
                <label key={item.id} className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={selectedItemIds.includes(item.id)} onChange={() => toggleItem(item.id)} />
                  <span className="truncate">
                    {item.name}{item.restaurantName ? ` (${item.restaurantName})` : ""}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Input label="Valid From" type="date" value={form.validFrom} onChange={(e) => setForm({ ...form, validFrom: e.target.value })} />
        <div className="space-y-2">
          <Input
            label="Valid Until"
            type="date"
            disabled={form.neverExpires}
            value={form.validUntil}
            onChange={(e) => setForm({ ...form, validUntil: e.target.value })}
          />
          <label className="flex items-center gap-2 text-xs text-text-secondary">
            <input
              type="checkbox"
              checked={form.neverExpires}
              onChange={(e) => setForm({ ...form, neverExpires: e.target.checked })}
            />
            No expiry
          </label>
        </div>
      </div>
      <div className="flex gap-2 justify-end pt-2">
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
        <Button
          onClick={() => onSave({
            ...form,
            applicableRestaurants: form.outletScope === "SELECTED" ? selectedOutletIds : [],
            applicableItems: form.itemScope === "SELECTED" ? selectedItemIds : [],
          })}
          disabled={(form.outletScope === "SELECTED" && selectedOutletIds.length === 0) || (form.itemScope === "SELECTED" && selectedItemIds.length === 0)}
        >
          Save Coupon
        </Button>
      </div>
    </div>
  );
}
