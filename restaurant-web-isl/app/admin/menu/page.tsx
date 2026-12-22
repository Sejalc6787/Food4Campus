"use client";

import { useEffect, useState, useCallback } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Badge, Input, EmptyState, Select, ImageUpload } from "@/components/ui";
import { Modal } from "@/components/ui/modal";
import { useTenant } from "@/lib/whitelabel";
import { api } from "@/lib/api/client";
import { toast } from "sonner";
import {
  Plus, Search, Edit2, Trash2, ToggleLeft, ToggleRight,
  ChevronDown, ChevronRight, Star, Leaf, Drumstick, Tag,
  Layers, UtensilsCrossed, Package, X,
} from "lucide-react";

// ─── Types ────────────────────────────────────────────────────
interface Category {
  id: string;
  restaurantId?: string;
  restaurant?: { id: string; name: string };
  name: string;
  description?: string;
  imageUrl?: string;
  sortOrder: number;
  isActive: boolean;
  _count?: { menuItems: number };
}

interface AddonOption {
  id?: string;
  name: string;
  price: number;
  isDefault: boolean;
  sortOrder: number;
}

interface Addon {
  id: string;
  name: string;
  isRequired: boolean;
  minSelect: number;
  maxSelect: number;
  sortOrder: number;
  options: AddonOption[];
}

interface MenuItem {
  id: string;
  restaurantId?: string;
  restaurant?: { id: string; name: string };
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  isVeg: boolean;
  isAvailable: boolean;
  preparedStock?: number | null;
  remainingStock?: number | null;
  isBestSeller: boolean;
  prepTimeMinutes?: number;
  calories?: number;
  categoryId: string;
  category?: { name: string; imageUrl?: string | null };
  customizations?: Addon[];
}

interface DisplayMenuItem extends MenuItem {
  outletNames?: string[];
}

interface MenuData {
  categories: Array<Category & { menuItems: MenuItem[] }>;
}

// ─── Helpers ──────────────────────────────────────────────────
const VegIcon = ({ isVeg }: { isVeg: boolean }) => (
  <div
    className={`w-5 h-5 border-2 flex-shrink-0 rounded flex items-center justify-center ${
      isVeg ? "border-green-600" : "border-red-600"
    }`}
  >
    <div className={`w-2.5 h-2.5 rounded-full ${isVeg ? "bg-green-600" : "bg-red-600"}`} />
  </div>
);

// ─── Main Page ────────────────────────────────────────────────
export default function AdminMenuPage() {
  const tenant = useTenant();
  const cs = tenant.locale.currencySymbol;

  const [menuData, setMenuData] = useState<MenuData | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("ALL");
  const [filterVeg, setFilterVeg] = useState<"ALL" | "VEG" | "NON_VEG">("ALL");
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set());
  const [outlets, setOutlets] = useState<any[]>([]);
  const [selectedOutletId, setSelectedOutletId] = useState<string>("ALL");

  // Modals
  const [itemModal, setItemModal] = useState<{ open: boolean; item?: MenuItem }>({ open: false });
  const [catModal, setCatModal] = useState<{ open: boolean; cat?: Category }>({ open: false });
  const [activeTab, setActiveTab] = useState<"items" | "categories">("items");

  const loadMenu = useCallback(async () => {
    setIsLoading(true);
    try {
      const url = selectedOutletId === "ALL" 
        ? "/admin/menu" 
        : `/admin/menu?restaurantId=${selectedOutletId}`;
      const res = await api.get<any>(url);
      const data: MenuData = res.data;
      setMenuData(data);
      setCategories(data.categories || []);
      setExpandedCats(new Set(data.categories?.map((c: any) => c.id)));
    } catch {
      toast.error("Failed to load menu");
    } finally {
      setIsLoading(false);
    }
  }, [selectedOutletId]);

  const loadOutlets = useCallback(async () => {
    try {
      const res = await api.get<any>("/admin/restaurants?limit=100");
      // Handle both [restaurants] and { data: [restaurants] } or { restaurants: [restaurants] }
      let fetchedOutlets = [];
      if (Array.isArray(res.data)) {
        fetchedOutlets = res.data;
      } else if (res.data && Array.isArray(res.data.restaurants)) {
        fetchedOutlets = res.data.restaurants;
      } else if (res.restaurants && Array.isArray(res.restaurants)) {
        fetchedOutlets = res.restaurants;
      } else if (Array.isArray(res)) {
        fetchedOutlets = res;
      }
      
      setOutlets(fetchedOutlets);
    } catch (err) {
      console.error("Failed to load outlets:", err);
      toast.error("Failed to load outlets");
    }
  }, []);

  useEffect(() => { loadMenu(); }, [loadMenu]);
  useEffect(() => { loadOutlets(); }, [loadOutlets]);

  const toggleExpand = (id: string) => {
    setExpandedCats((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    try {
      await api.patch(`/admin/menu/items/${item.id}/availability`, { isAvailable: !item.isAvailable });
      loadMenu();
    } catch { toast.error("Failed to update"); }
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm("Delete this item? This cannot be undone.")) return;
    try {
      await api.delete(`/admin/menu/items/${id}`);
      toast.success("Item deleted");
      loadMenu();
    } catch { toast.error("Failed to delete item"); }
  };

  const handleDeleteCategory = async (id: string) => {
    if (!confirm("Delete this category and all its items? This cannot be undone.")) return;
    try {
      await api.delete(`/admin/menu/categories/${id}`);
      toast.success("Category deleted");
      loadMenu();
    } catch { toast.error("Failed to delete category"); }
  };

  // Filtered items view
  const allItems = (menuData?.categories || []).flatMap((cat) =>
    (cat.menuItems || []).map((item) => ({
      ...item,
      imageUrl: item.imageUrl ?? cat.imageUrl ?? item.category?.imageUrl ?? undefined,
      category: { name: cat.name, imageUrl: cat.imageUrl ?? item.category?.imageUrl },
      restaurant: item.restaurant ?? cat.restaurant,
    }))
  );
  const filteredItems = allItems.filter((item) => {
    const matchSearch = item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.description?.toLowerCase().includes(search.toLowerCase()) ||
      item.category?.name.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === "ALL" || item.categoryId === filterCat;
    const matchVeg = filterVeg === "ALL" || (filterVeg === "VEG" ? item.isVeg : !item.isVeg);
    return matchSearch && matchCat && matchVeg;
  });
  const displayItems: DisplayMenuItem[] = selectedOutletId === "ALL"
    ? Array.from(filteredItems.reduce((map, item) => {
        const key = [
          item.name.trim().toLowerCase(),
          item.category?.name?.trim().toLowerCase() ?? "",
          Number(item.price),
        ].join("|");
        const existing = map.get(key);
        if (existing) {
          const outletName = item.restaurant?.name ?? "Unknown outlet";
          existing.outletNames = Array.from(new Set([...(existing.outletNames ?? []), outletName]));
        } else {
          map.set(key, {
            ...item,
            outletNames: [item.restaurant?.name ?? "Unknown outlet"],
          });
        }
        return map;
      }, new Map<string, DisplayMenuItem>()).values())
    : filteredItems;

  const stats = {
    total: allItems.length,
    available: allItems.filter((i) => i.isAvailable).length,
    veg: allItems.filter((i) => i.isVeg).length,
    bestSeller: allItems.filter((i) => i.isBestSeller).length,
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Menu Management" />
      <div className="p-6">
        <PageHeader
          title="Menu Management"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Menu" }]}
          actions={
            <div className="flex gap-2">
              <Button
                variant="outline" size="sm" icon={<Tag size={16} />}
                onClick={() => {
                  if (selectedOutletId === "ALL") {
                    toast.error("Select one outlet before creating a category");
                    return;
                  }
                  setCatModal({ open: true });
                }}
              >
                New Category
              </Button>
              <Button
                size="sm" icon={<Plus size={16} />}
                onClick={() => setItemModal({ open: true })}
              >
                Add Food Item
              </Button>
            </div>
          }
        />

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { icon: <UtensilsCrossed size={18} />, label: "Total Items", value: stats.total, color: "text-primary" },
            { icon: <ToggleRight size={18} />, label: "Available", value: stats.available, color: "text-green-600" },
            { icon: <Leaf size={18} />, label: "Vegetarian", value: stats.veg, color: "text-green-600" },
            { icon: <Star size={18} />, label: "Best Sellers", value: stats.bestSeller, color: "text-yellow-600" },
          ].map(({ icon, label, value, color }) => (
            <div key={label} className="bg-surface-light rounded-xl border border-border-light p-4 flex items-center gap-3">
              <div className={`${color} bg-current/10 rounded-lg p-2`}>{icon}</div>
              <div>
                <p className="text-xs text-text-secondary">{label}</p>
                <p className="text-xl font-bold">{value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Tab Bar */}
        <div className="flex gap-1 mb-6 bg-surface-light border border-border-light rounded-lg p-1 w-fit">
          {(["items", "categories"] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors capitalize ${
                activeTab === tab
                  ? "bg-primary text-white shadow-sm"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {tab === "items" ? `Food Items (${allItems.length})` : `Categories (${categories.length})`}
            </button>
          ))}
        </div>

        {activeTab === "items" ? (
          <>
            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3 mb-5">
               <div className="w-56">
                 <Select
                   value={selectedOutletId}
                   onChange={(e) => setSelectedOutletId(e.target.value)}
                   options={[
                     { value: "ALL", label: "All Outlets" },
                     ...outlets.map((o) => ({ value: o.id, label: o.name }))
                   ]}
                   className="!bg-surface-white font-semibold text-primary border-primary/20 shadow-sm"
                 />
               </div>
              <div className="relative flex-1 min-w-[200px] max-w-sm">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
                <input
                  type="text" placeholder="Search items..."
                  value={search} onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border-light focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none bg-surface-light"
                />
              </div>
              <select
                value={filterCat}
                onChange={(e) => setFilterCat(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-border-light bg-surface-light outline-none focus:border-primary"
              >
                <option value="ALL">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <div className="flex gap-1 bg-surface-light border border-border-light rounded-lg p-1">
                {(["ALL", "VEG", "NON_VEG"] as const).map((v) => (
                  <button
                    key={v}
                    onClick={() => setFilterVeg(v)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                      filterVeg === v
                        ? v === "VEG" ? "bg-green-100 text-green-700" : v === "NON_VEG" ? "bg-red-100 text-red-700" : "bg-primary text-white"
                        : "text-text-secondary hover:text-text-primary"
                    }`}
                  >
                    {v === "VEG" ? "🌿 Veg" : v === "NON_VEG" ? "🍗 Non-Veg" : "All"}
                  </button>
                ))}
              </div>
            </div>

            {/* Items Table */}
            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-16 rounded-xl bg-border-light/40 animate-pulse" />
                ))}
              </div>
            ) : displayItems.length === 0 ? (
              <EmptyState
                title="No food items found"
                description={search ? "Try clearing filters" : "Start adding food items to your menu"}
                action={
                  <Button size="sm" icon={<Plus size={16} />} onClick={() => setItemModal({ open: true })}>
                    Add First Item
                  </Button>
                }
              />
            ) : (
              <div className="bg-surface-light rounded-xl border border-border-light overflow-hidden">
                {/* Header */}
                <div className="grid grid-cols-12 gap-2 px-4 py-2 border-b border-border-light bg-bg-light text-xs font-semibold text-text-secondary uppercase tracking-wide">
                  <div className="col-span-4">Item</div>
                  <div className="col-span-2">Outlet</div>
                  <div className="col-span-2">Category</div>
                  <div className="col-span-1 text-right">Price</div>
                  <div className="col-span-1 text-center">Stock</div>
                  <div className="col-span-1 text-center">Status</div>
                  <div className="col-span-2 text-right">Actions</div>
                </div>
                <div className="divide-y divide-border-light">
                  {displayItems.map((item) => (
                    <div key={item.id} className="grid grid-cols-12 gap-2 items-center px-4 py-3 hover:bg-bg-light/60 transition-colors">
                      {/* Item name + indicators */}
                      <div className="col-span-4 flex items-center gap-2 min-w-0">
                        {item.imageUrl ? (
                          <img src={item.imageUrl} alt={item.name} className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <UtensilsCrossed size={16} className="text-primary" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <VegIcon isVeg={item.isVeg} />
                            <p className="text-sm font-medium truncate">{item.name}</p>
                            {item.isBestSeller && (
                              <span className="flex-shrink-0 text-[10px] font-bold bg-yellow-100 text-yellow-700 px-1.5 py-0.5 rounded-full">★ BEST</span>
                            )}
                            {(item.customizations?.length ?? 0) > 0 && (
                              <span className="flex-shrink-0 text-[10px] font-bold bg-purple-100 text-purple-700 px-1.5 py-0.5 rounded-full">
                                {item.customizations!.length} add-on{item.customizations!.length !== 1 ? "s" : ""}
                              </span>
                            )}
                          </div>
                          {item.description && (
                            <p className="text-xs text-text-secondary truncate">{item.description}</p>
                          )}
                        </div>
                      </div>
                      <div className="col-span-2 min-w-0">
                        <div className="flex flex-wrap gap-1">
                          {(item.outletNames ?? [item.restaurant?.name ?? "Unknown outlet"]).slice(0, 3).map((name) => (
                            <span key={name} className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                              {name}
                            </span>
                          ))}
                          {(item.outletNames?.length ?? 0) > 3 && (
                            <span className="rounded-full bg-border-light px-2 py-0.5 text-[10px] font-semibold text-text-secondary">
                              +{(item.outletNames?.length ?? 0) - 3}
                            </span>
                          )}
                        </div>
                      </div>
                      {/* Category */}
                      <div className="col-span-2">
                        <Badge variant="default" className="text-xs">{item.category?.name}</Badge>
                      </div>
                      {/* Price */}
                      <div className="col-span-1 text-right text-sm font-semibold">
                        {cs}{Number(item.price).toLocaleString()}
                      </div>
                      {/* Stock countdown */}
                      <div className="col-span-1 text-center">
                        {item.preparedStock == null ? (
                          <span className="text-xs text-text-secondary">No limit</span>
                        ) : (
                          <div className="leading-tight">
                            <p className={`text-sm font-bold ${(item.remainingStock ?? 0) <= 0 ? "text-danger" : "text-text-primary"}`}>
                              {item.remainingStock ?? 0}
                            </p>
                            <p className="text-[10px] text-text-secondary">of {item.preparedStock}</p>
                          </div>
                        )}
                      </div>
                      {/* Availability toggle */}
                      <div className="col-span-1 flex justify-center">
                        <button
                          onClick={() => handleToggleAvailability(item)}
                          title={item.isAvailable ? "Available — click to disable" : "Unavailable — click to enable"}
                        >
                          {item.isAvailable
                            ? <ToggleRight size={24} className="text-green-600" />
                            : <ToggleLeft size={24} className="text-text-secondary" />}
                        </button>
                      </div>
                      {/* Edit / Delete */}
                      <div className="col-span-2 flex items-center justify-end gap-2">
                        <button
                          onClick={() => setItemModal({ open: true, item })}
                          className="text-text-secondary hover:text-primary transition-colors"
                          title="Edit"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          onClick={() => handleDeleteItem(item.id)}
                          className="text-text-secondary hover:text-danger transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          /* Categories Tab */
          <div className="space-y-3">
            <div className="w-56">
              <Select
                value={selectedOutletId}
                onChange={(e) => setSelectedOutletId(e.target.value)}
                options={[
                  { value: "ALL", label: "All Outlets" },
                  ...outlets.map((o) => ({ value: o.id, label: o.name }))
                ]}
                className="!bg-surface-white font-semibold text-primary border-primary/20 shadow-sm"
              />
            </div>
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-20 rounded-xl bg-border-light/40 animate-pulse" />
              ))
            ) : categories.length === 0 ? (
              <EmptyState
                title="No categories yet"
                description="Categories help organise your menu items"
                action={
                  <Button
                    size="sm"
                    icon={<Plus size={16} />}
                    onClick={() => {
                      if (selectedOutletId === "ALL") {
                        toast.error("Select one outlet before creating a category");
                        return;
                      }
                      setCatModal({ open: true });
                    }}
                  >
                    Add Category
                  </Button>
                }
              />
            ) : (
              categories.map((cat) => (
                <div key={cat.id} className="bg-surface-light rounded-xl border border-border-light overflow-hidden">
                  <div className="flex items-center gap-3 p-4">
                    {cat.imageUrl ? (
                      <img src={cat.imageUrl} alt={cat.name} className="w-12 h-12 rounded-lg object-cover flex-shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Layers size={20} className="text-primary" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{cat.name}</p>
                        {cat.restaurant?.name && (
                          <Badge variant="default" className="text-xs">{cat.restaurant.name}</Badge>
                        )}
                        <Badge variant={cat.isActive ? "success" : "danger"} className="text-xs">
                          {cat.isActive ? "Active" : "Hidden"}
                        </Badge>
                      </div>
                      {cat.description && (
                        <p className="text-xs text-text-secondary truncate">{cat.description}</p>
                      )}
                      <p className="text-xs text-text-secondary mt-0.5">
                        {cat._count?.menuItems ?? 0} items · Sort order: {cat.sortOrder}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setCatModal({ open: true, cat })}
                        className="text-text-secondary hover:text-primary transition-colors p-1"
                      >
                        <Edit2 size={15} />
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(cat.id)}
                        className="text-text-secondary hover:text-danger transition-colors p-1"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* ─── Food Item Modal ─────────────────────────────────── */}
      <Modal
        isOpen={itemModal.open}
        onClose={() => setItemModal({ open: false })}
        title={itemModal.item ? "Edit Food Item" : "Add New Food Item"}
      >
        <ItemForm
          item={itemModal.item ?? null}
          categories={categories}
          outlets={outlets}
          selectedOutletId={selectedOutletId}
          currencySymbol={cs}
          onSave={async (body) => {
            try {
              if (itemModal.item?.id) {
                await api.patch(`/admin/menu/items/${itemModal.item.id}`, body);
                toast.success("Item updated");
              } else {
                await api.post("/admin/menu/items", body);
                toast.success("Item created");
              }
              setItemModal({ open: false });
              loadMenu();
            } catch {
              toast.error("Failed to save item");
            }
          }}
          onCancel={() => setItemModal({ open: false })}
        />
      </Modal>

      {/* ─── Category Modal ──────────────────────────────────── */}
      <Modal
        isOpen={catModal.open}
        onClose={() => setCatModal({ open: false })}
        title={catModal.cat ? "Edit Category" : "New Category"}
        size="sm"
      >
        <CategoryForm
          cat={catModal.cat ?? null}
          onSave={async (body) => {
            try {
               const payload = {
                 ...body,
                 restaurantId: selectedOutletId !== "ALL" ? selectedOutletId : undefined
               };
               if (catModal.cat?.id) {
                 await api.patch(`/admin/menu/categories/${catModal.cat.id}`, payload);
                 toast.success("Category updated");
               } else {
                 await api.post("/admin/menu/categories", payload);
                 toast.success("Category created");
               }
              setCatModal({ open: false });
              loadMenu();
            } catch {
              toast.error("Failed to save category");
            }
          }}
          onCancel={() => setCatModal({ open: false })}
        />
      </Modal>
    </div>
  );
}

// ─── Item Form ────────────────────────────────────────────────
function ItemForm({
  item, categories, outlets, selectedOutletId, currencySymbol, onSave, onCancel,
}: {
  item: MenuItem | null;
  categories: Category[];
  outlets: Array<{ id: string; name: string }>;
  selectedOutletId: string;
  currencySymbol: string;
  onSave: (data: Record<string, unknown>) => void;
  onCancel: () => void;
}) {
  const existingPortionGroup = item?.customizations?.find((group) => {
    const name = group.name.toLowerCase();
    return group.isRequired && group.maxSelect === 1 && group.options.length > 1 && (name.includes("portion") || name.includes("size"));
  });

  const [form, setForm] = useState({
    name: item?.name ?? "",
    description: item?.description ?? "",
    price: String(item?.price ?? ""),
    categoryId: item?.categoryId ?? categories[0]?.id ?? "",
    imageUrl: item?.imageUrl ?? "",
    isVeg: item?.isVeg ?? true,
    isBestSeller: item?.isBestSeller ?? false,
    isAvailable: item?.isAvailable ?? true,
    preparedStock: item?.preparedStock == null ? "" : String(item.preparedStock),
    prepTimeMinutes: String(item?.prepTimeMinutes ?? "15"),
    calories: String((item as any)?.calories ?? ""),
    protein: String((item as any)?.protein ?? ""),
    weight: (item as any)?.weight ?? "",
    spiceLevel: String((item as any)?.spiceLevel ?? "0"),
    keyIngredients: ((item as any)?.keyIngredients ?? []).join(", "),
  });
  const [enablePortionPrices, setEnablePortionPrices] = useState(Boolean(existingPortionGroup));
  const [selectedOutletIds, setSelectedOutletIds] = useState<string[]>(
    item?.restaurantId
      ? [item.restaurantId]
      : selectedOutletId !== "ALL"
        ? [selectedOutletId]
        : outlets.map((outlet) => outlet.id)
  );
  const [portionPrices, setPortionPrices] = useState<Array<{ name: string; price: string; isDefault: boolean }>>(
    existingPortionGroup?.options?.map((option, index) => ({
      name: option.name,
      price: String(option.price),
      isDefault: option.isDefault || index === 0,
    })) ?? [
      { name: "Regular", price: String(item?.price ?? ""), isDefault: true },
      { name: "Medium", price: "", isDefault: false },
      { name: "Large", price: "", isDefault: false },
    ]
  );

  const set = (k: keyof typeof form, v: unknown) => setForm((p) => ({ ...p, [k]: v }));
  const updatePortionPrice = (index: number, field: "name" | "price", value: string) => {
    setPortionPrices((prev) => prev.map((portion, i) => i === index ? { ...portion, [field]: value } : portion));
  };
  const setDefaultPortion = (index: number) => {
    setPortionPrices((prev) => prev.map((portion, i) => ({ ...portion, isDefault: i === index })));
  };
  const addPortion = () => {
    setPortionPrices((prev) => [...prev, { name: "", price: "", isDefault: false }]);
  };
  const removePortion = (index: number) => {
    setPortionPrices((prev) => {
      const next = prev.filter((_, i) => i !== index);
      return next.some((portion) => portion.isDefault)
        ? next
        : next.map((portion, i) => ({ ...portion, isDefault: i === 0 }));
    });
  };
  const validPortions = portionPrices.filter((portion) => portion.name.trim() && Number(portion.price) > 0);
  const portionPricesValid = !enablePortionPrices || validPortions.length >= 2;
  const availableCategories = selectedOutletIds.length > 0
    ? categories.filter((category) => !category.restaurantId || selectedOutletIds.includes(category.restaurantId))
    : categories;
  const selectedCategoryId = availableCategories.some((category) => category.id === form.categoryId)
    ? form.categoryId
    : availableCategories[0]?.id ?? "";
  const toggleOutlet = (outletId: string) => {
    setSelectedOutletIds((prev) => prev.includes(outletId)
      ? prev.filter((id) => id !== outletId)
      : [...prev, outletId]);
  };

  return (
    <div className="space-y-2.5">
       <div className="max-h-[55vh] overflow-y-auto pr-2 custom-scrollbar space-y-2.5 py-0.5">
         <div className="grid grid-cols-2 gap-2">
           <Input label="Item Name *" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Paneer Tikka" />
           <Input
             label={`Price (${currencySymbol}) *`}
             type="number"
             value={form.price}
             onChange={(e) => set("price", e.target.value)}
             placeholder="0.00"
           />
         </div>

         {!item?.id && outlets.length > 0 && (
           <div className="rounded-lg border border-border-light bg-surface-light p-3 space-y-2">
             <div className="flex items-center justify-between">
               <p className="text-xs font-bold text-text-primary">Available at outlets</p>
               <button
                 type="button"
                 onClick={() => setSelectedOutletIds(
                   selectedOutletIds.length === outlets.length ? [] : outlets.map((outlet) => outlet.id)
                 )}
                 className="text-[11px] font-semibold text-primary"
               >
                 {selectedOutletIds.length === outlets.length ? "Clear all" : "All outlets"}
               </button>
             </div>
             <div className="grid grid-cols-2 gap-2">
               {outlets.map((outlet) => (
                 <label key={outlet.id} className="flex items-center gap-2 rounded-md border border-border-light bg-bg-light px-2 py-1.5 text-xs font-medium">
                   <input
                     type="checkbox"
                     checked={selectedOutletIds.includes(outlet.id)}
                     onChange={() => toggleOutlet(outlet.id)}
                   />
                   <span className="truncate">{outlet.name}</span>
                 </label>
               ))}
             </div>
           </div>
         )}

         <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-2.5">
           <div className="flex items-start justify-between gap-3">
             <div>
               <p className="text-xs font-bold text-text-primary">Portion size prices</p>
               <p className="text-[11px] text-text-secondary">
                 Add full prices for sizes like Regular, Medium, and Large. Disable this to remove portion choices from the app.
               </p>
             </div>
             <button
               type="button"
               onClick={() => {
                 const next = !enablePortionPrices;
                 setEnablePortionPrices(next);
                 if (next && !portionPrices[0]?.price && form.price) {
                   setPortionPrices((prev) => prev.map((portion, index) => index === 0 ? { ...portion, price: form.price } : portion));
                 }
               }}
               className={`px-3 py-1 rounded-md border text-[11px] font-bold ${
                 enablePortionPrices
                   ? "border-primary bg-primary text-white"
                   : "border-border-light bg-surface-light text-text-secondary"
               }`}
             >
               {enablePortionPrices ? "Enabled" : "Add sizes"}
             </button>
           </div>

           {enablePortionPrices && (
             <div className="space-y-2">
               {portionPrices.map((portion, index) => (
                 <div key={index} className="grid grid-cols-[1fr_120px_72px_28px] gap-2 items-center">
                   <input
                     type="text"
                     value={portion.name}
                     onChange={(e) => updatePortionPrice(index, "name", e.target.value)}
                     placeholder="Regular"
                     className="rounded-lg border border-border-light px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none bg-surface-light"
                   />
                   <div className="relative">
                     <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-text-secondary">{currencySymbol}</span>
                     <input
                       type="number"
                       min="0"
                       step="0.5"
                       value={portion.price}
                       onChange={(e) => updatePortionPrice(index, "price", e.target.value)}
                       placeholder="Price"
                       className="w-full pl-6 pr-2 py-2 text-sm rounded-lg border border-border-light focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none bg-surface-light"
                     />
                   </div>
                   <button
                     type="button"
                     onClick={() => setDefaultPortion(index)}
                     className={`rounded-md border px-2 py-2 text-[10px] font-bold ${
                       portion.isDefault
                         ? "border-green-300 bg-green-50 text-green-700"
                         : "border-border-light bg-surface-light text-text-secondary"
                     }`}
                   >
                     Default
                   </button>
                   {portionPrices.length > 2 ? (
                     <button type="button" onClick={() => removePortion(index)} className="p-1 text-text-secondary hover:text-danger">
                       <X size={14} />
                     </button>
                   ) : (
                     <span />
                   )}
                 </div>
               ))}
               <div className="flex items-center justify-between">
                 <button type="button" onClick={addPortion} className="flex items-center gap-1 text-xs font-semibold text-primary">
                   <Plus size={12} /> Add another size
                 </button>
                 {!portionPricesValid && (
                   <span className="text-[11px] font-medium text-danger">Add at least 2 portion prices</span>
                 )}
               </div>
             </div>
           )}
         </div>

         <div className="grid grid-cols-2 gap-2">
           <Select
             label="Category *"
             value={selectedCategoryId}
             onChange={(e) => set("categoryId", e.target.value)}
             options={availableCategories.map((c) => ({
               value: c.id,
               label: c.restaurant?.name ? `${c.name} (${c.restaurant.name})` : c.name,
             }))}
           />
           <Input
             label="Prep Time (min)"
             type="number"
             value={form.prepTimeMinutes}
             onChange={(e) => set("prepTimeMinutes", e.target.value)}
             placeholder="15"
           />
         </div>

         <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-2">
           <div>
             <p className="text-xs font-bold text-amber-900">Backend stock countdown</p>
             <p className="text-[11px] text-amber-800">
               Enter prepared plate count for today. Customer app will only see Out of Stock when it reaches 0.
             </p>
           </div>
           <Input
             label="Prepared Plates"
             type="number"
             value={form.preparedStock}
             onChange={(e) => set("preparedStock", e.target.value)}
             placeholder="100"
           />
           {item?.preparedStock != null && (
             <p className="text-[11px] text-amber-800">
               Current remaining: <span className="font-bold">{item.remainingStock ?? 0}</span> of {item.preparedStock}
             </p>
           )}
         </div>

         <div className="grid grid-cols-3 gap-2">
           <Input label="Calories" type="number" value={form.calories} onChange={(e) => set("calories", e.target.value)} placeholder="720" />
           <Input label="Protein (g)" type="number" value={form.protein} onChange={(e) => set("protein", e.target.value)} placeholder="32" />
           <Input label="Weight" value={form.weight} onChange={(e) => set("weight", e.target.value)} placeholder="500g" />
         </div>

         <div className="grid grid-cols-2 gap-2">
           <Select
             label="Spice Level"
             value={form.spiceLevel}
             onChange={(e) => set("spiceLevel", e.target.value)}
             options={[
               { value: "0", label: "🌿 Not Spicy" },
               { value: "1", label: "🌶 Mild" },
               { value: "2", label: "🌶🌶 Medium" },
               { value: "3", label: "🌶🌶🌶 Hot" },
             ]}
           />
            <div className="flex flex-col">
              <label className="text-[9px] font-bold text-text-secondary uppercase mb-1">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => set("description", e.target.value)}
                placeholder="Summary..."
                className="w-full rounded border border-border-light px-2 py-1 text-xs min-h-[36px] focus:ring-1 focus:ring-primary/20 focus:border-primary outline-none resize-none"
              />
            </div>
         </div>

         <Input
           label="Key Ingredients"
           value={form.keyIngredients}
           onChange={(e) => set("keyIngredients", e.target.value)}
           placeholder="Paneer, Saffron, Rice"
         />

         <div className="grid grid-cols-2 gap-3 items-end">
            <ImageUpload
              label="Item Image"
              value={form.imageUrl}
              onChange={(url) => set("imageUrl", url)}
              onClear={() => set("imageUrl", "")}
              className="scale-[0.85] origin-bottom-left"
            />
            <div className="flex flex-col gap-1.5 pb-2">
              {[
                { key: "isVeg", label: "Vegetarian 🌿", color: "green" },
                { key: "isBestSeller", label: "Best Seller ★", color: "yellow" },
                { key: "isAvailable", label: "Available", color: "blue" },
              ].map(({ key, label, color }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => set(key as keyof typeof form, !form[key as keyof typeof form])}
                  className={`flex items-center justify-center py-1 rounded border transition-colors text-[9px] font-bold ${
                    form[key as keyof typeof form]
                      ? `border-${color}-300 bg-${color}-50 text-${color}-700`
                      : "border-border-light bg-bg-light text-text-secondary"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
         </div>

         {/* Add-ons / Customizations (only for existing items) */}
         {item?.id && (
           <AddonsManager itemId={item.id} currencySymbol={currencySymbol} initialAddons={(item as any).customizations ?? []} />
         )}
       </div>

      <div className="flex gap-2 justify-end pt-2 border-t border-border-light/40">
        <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
        <Button
          size="sm"
          className="px-6"
          onClick={() =>
            onSave({
              name: form.name,
              description: form.description,
              price: parseFloat(form.price) || 0,
              categoryId: selectedCategoryId,
              restaurantIds: item?.id ? undefined : selectedOutletIds,
              imageUrl: form.imageUrl || null,
              isVeg: form.isVeg,
              isBestSeller: form.isBestSeller,
              isAvailable: form.isAvailable,
              preparedStock: form.preparedStock === "" ? null : Math.max(0, parseInt(form.preparedStock) || 0),
              preparationTime: parseInt(form.prepTimeMinutes) || 15,
              calories: form.calories ? parseInt(form.calories) : null,
              protein: form.protein ? parseFloat(form.protein) : null,
              weight: form.weight || null,
              spiceLevel: parseInt(form.spiceLevel) || 0,
              keyIngredients: form.keyIngredients
                ? form.keyIngredients.split(",").map((s: string) => s.trim()).filter(Boolean)
                : [],
              portionSizes: enablePortionPrices
                ? validPortions.map((portion) => ({
                    name: portion.name.trim(),
                    price: parseFloat(portion.price) || 0,
                    isDefault: portion.isDefault,
                  }))
                : [],
              prepTimeMinutes: parseInt(form.prepTimeMinutes) || 15,
            })
          }
          disabled={!form.name || !form.price || !selectedCategoryId || !portionPricesValid || (!item?.id && selectedOutletIds.length === 0)}
        >
          {item ? "Update Item" : "Create Item"}
        </Button>
      </div>
    </div>
  );
}

// ─── Addons Manager ───────────────────────────────────────────
function AddonsManager({
  itemId,
  currencySymbol,
  initialAddons,
}: {
  itemId: string;
  currencySymbol: string;
  initialAddons: Addon[];
}) {
  const [addons, setAddons] = useState<Addon[]>(initialAddons);
  const [showForm, setShowForm] = useState(false);
  const [editingAddon, setEditingAddon] = useState<Addon | null>(null);

  const loadAddons = async () => {
    try {
      const res = await api.get<any>(`/admin/menu/items/${itemId}/addons`);
      setAddons(res.data || []);
    } catch { /* ignore */ }
  };

  const handleDelete = async (addonId: string) => {
    if (!confirm("Delete this add-on group?")) return;
    try {
      await api.delete(`/admin/menu/addons/${addonId}`);
      toast.success("Add-on deleted");
      loadAddons();
    } catch {
      toast.error("Failed to delete");
    }
  };

  return (
    <div className="border-t border-border-light pt-4 mt-2">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Package size={16} className="text-primary" />
          <h3 className="text-sm font-bold">Add-ons / Customizations</h3>
          <span className="text-xs text-text-secondary">({addons.length})</span>
        </div>
        <button
          type="button"
          onClick={() => { setEditingAddon(null); setShowForm(true); }}
          className="flex items-center gap-1 text-xs font-semibold text-primary hover:text-primary/80 transition-colors"
        >
          <Plus size={14} /> Add Group
        </button>
      </div>

      {/* Existing add-on groups */}
      {addons.length === 0 && !showForm && (
        <p className="text-xs text-text-secondary italic py-2">
          No add-ons yet. Use &quot;Portion Size&quot; for Regular/Medium/Large prices, or add groups like &quot;Extra Roti&quot;.
        </p>
      )}

      <div className="space-y-2">
        {addons.map((addon) => (
          (() => {
            const isPortionGroup = addon.isRequired && addon.maxSelect === 1 && addon.options.length > 1 &&
              (addon.name.toLowerCase().includes("portion") || addon.name.toLowerCase().includes("size"));
            return (
          <div
            key={addon.id}
            className="rounded-lg border border-border-light bg-bg-light p-3"
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">{addon.name}</span>
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                  addon.isRequired
                    ? "bg-red-100 text-red-700"
                    : "bg-gray-100 text-gray-600"
                }`}>
                  {addon.isRequired ? "Required" : "Optional"}
                </span>
                {addon.maxSelect > 1 && (
                  <span className="text-[10px] text-text-secondary">
                    Select {addon.minSelect}–{addon.maxSelect}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => { setEditingAddon(addon); setShowForm(true); }}
                  className="p-1 text-text-secondary hover:text-primary transition-colors"
                >
                  <Edit2 size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(addon.id)}
                  className="p-1 text-text-secondary hover:text-danger transition-colors"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
            {addon.options.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {addon.options.map((opt, i) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1 text-xs bg-surface-light border border-border-light rounded-md px-2 py-1"
                  >
                    {opt.name}
                    {opt.price > 0 && (
                      <span className="text-primary font-semibold">
                        {isPortionGroup ? "" : "+"}{currencySymbol}{opt.price}
                      </span>
                    )}
                  </span>
                ))}
              </div>
            )}
          </div>
            );
          })()
        ))}
      </div>

      {/* Inline create/edit form */}
      {showForm && (
        <AddonForm
          itemId={itemId}
          addon={editingAddon}
          currencySymbol={currencySymbol}
          onSaved={() => { setShowForm(false); setEditingAddon(null); loadAddons(); }}
          onCancel={() => { setShowForm(false); setEditingAddon(null); }}
        />
      )}
    </div>
  );
}

// ─── Addon Form (inline) ──────────────────────────────────────
function AddonForm({
  itemId,
  addon,
  currencySymbol,
  onSaved,
  onCancel,
}: {
  itemId: string;
  addon: Addon | null;
  currencySymbol: string;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(addon?.name ?? "");
  const [isRequired, setIsRequired] = useState(addon?.isRequired ?? true);
  const [maxSelect, setMaxSelect] = useState(String(addon?.maxSelect ?? "1"));
  const [options, setOptions] = useState<Array<{ name: string; price: string }>>(
    addon?.options?.map((o) => ({ name: o.name, price: String(o.price) })) ?? [
      { name: "Regular", price: "0" },
      { name: "Large", price: "0" },
    ]
  );
  const [isSaving, setIsSaving] = useState(false);

  const applyPortionTemplate = () => {
    setName("Portion Size");
    setIsRequired(true);
    setMaxSelect("1");
    setOptions([
      { name: "Regular", price: "0" },
      { name: "Medium", price: "0" },
      { name: "Large", price: "0" },
    ]);
    toast.message("Set each portion price to the full item price for that size");
  };

  const addOption = () => setOptions([...options, { name: "", price: "0" }]);
  const removeOption = (i: number) => setOptions(options.filter((_, idx) => idx !== i));
  const updateOption = (i: number, field: "name" | "price", val: string) => {
    const next = [...options];
    next[i] = { ...next[i]!, [field]: val };
    setOptions(next);
  };

  const handleSave = async () => {
    if (!name.trim()) { toast.error("Group name is required"); return; }
    const validOptions = options.filter((o) => o.name.trim());
    if (validOptions.length === 0) { toast.error("Add at least one option"); return; }

    setIsSaving(true);
    try {
      const payload = {
        name: name.trim(),
        isRequired,
        minSelect: isRequired ? 1 : 0,
        maxSelect: parseInt(maxSelect) || 1,
        options: validOptions.map((o) => ({
          name: o.name.trim(),
          price: parseFloat(o.price) || 0,
        })),
      };

      if (addon?.id) {
        await api.patch(`/admin/menu/addons/${addon.id}`, payload);
        toast.success("Add-on updated");
      } else {
        await api.post(`/admin/menu/items/${itemId}/addons`, payload);
        toast.success("Add-on created");
      }
      onSaved();
    } catch {
      toast.error("Failed to save add-on");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mt-3 rounded-lg border-2 border-primary/20 bg-primary/5 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-bold">{addon ? "Edit Add-on Group" : "New Add-on Group"}</h4>
        <button type="button" onClick={onCancel} className="text-text-secondary hover:text-text-primary p-1">
          <X size={16} />
        </button>
      </div>

      {!addon && (
        <button
          type="button"
          onClick={applyPortionTemplate}
          className="w-full rounded-lg border border-dashed border-primary/40 bg-primary/5 px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/10"
        >
          Use Portion Size template (Regular / Medium / Large)
        </button>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Input
          label="Group Name *"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Portion Size, Extra Roti"
        />
        <Input
          label="Max Selections"
          type="number"
          min="1"
          value={maxSelect}
          onChange={(e) => setMaxSelect(e.target.value)}
        />
      </div>

      <button
        type="button"
        onClick={() => setIsRequired(!isRequired)}
        className={`px-3 py-1.5 rounded-lg border-2 text-xs font-semibold transition-colors ${
          isRequired
            ? "border-red-400 bg-red-50 text-red-700"
            : "border-border-light bg-bg-light text-text-secondary"
        }`}
      >
        {isRequired ? "✓ Required" : "Optional"}
      </button>

      {/* Options list */}
      <div>
        <label className="block text-xs font-semibold text-text-secondary mb-1.5 uppercase tracking-wide">
          Options
        </label>
        <div className="space-y-2">
          {options.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                type="text"
                value={opt.name}
                onChange={(e) => updateOption(i, "name", e.target.value)}
                placeholder="Option name (e.g. Extra Butter Roti)"
                className="flex-1 rounded-lg border border-border-light px-3 py-2 text-sm focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none bg-surface-light"
              />
              <div className="relative w-28">
                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-text-secondary">{currencySymbol}</span>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={opt.price}
                  onChange={(e) => updateOption(i, "price", e.target.value)}
                  placeholder="0"
                  className="w-full pl-6 pr-2 py-2 text-sm rounded-lg border border-border-light focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none bg-surface-light"
                />
              </div>
              {options.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeOption(i)}
                  className="p-1.5 text-text-secondary hover:text-danger transition-colors"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          ))}
        </div>
        <button
          type="button"
          onClick={addOption}
          className="mt-2 flex items-center gap-1 text-xs font-medium text-primary hover:text-primary/80 transition-colors"
        >
          <Plus size={12} /> Add option
        </button>
      </div>

      <div className="flex gap-2 justify-end pt-1">
        <Button variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
        <Button size="sm" onClick={handleSave} isLoading={isSaving}>
          {addon ? "Update Group" : "Create Group"}
        </Button>
      </div>
    </div>
  );
}

// ─── Category Form ────────────────────────────────────────────
function CategoryForm({
  cat, onSave, onCancel,
}: {
  cat: Category | null;
  onSave: (data: Record<string, unknown>) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    name: cat?.name ?? "",
    description: cat?.description ?? "",
    imageUrl: cat?.imageUrl ?? "",
    sortOrder: String(cat?.sortOrder ?? "0"),
    isActive: cat?.isActive ?? true,
  });

  return (
    <div className="space-y-4">
      <div className="max-h-[60vh] overflow-y-auto pr-1.5 custom-scrollbar space-y-4 py-1">
        <Input
          label="Category Name *"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          placeholder="e.g. Starters, Main Course..."
        />
        <div>
          <label className="block text-sm font-medium mb-1.5 text-text-secondary uppercase text-[10px] font-bold">Description</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Brief description..."
            className="w-full rounded-lg border border-border-light px-3 py-2 text-sm min-h-[60px] focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none resize-none"
          />
        </div>
        <ImageUpload
          label="Category Image"
          value={form.imageUrl}
          onChange={(url) => setForm({ ...form, imageUrl: url })}
          onClear={() => setForm({ ...form, imageUrl: "" })}
          hint="Upload a category image"
          className="scale-95 origin-left"
        />
        <div className="grid grid-cols-2 gap-3">
          <Input
            label="Sort Order"
            type="number" min="0"
            value={form.sortOrder}
            onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
          />
          <div className="flex flex-col justify-end">
            <button
              type="button"
              onClick={() => setForm({ ...form, isActive: !form.isActive })}
              className={`p-2.5 rounded-lg border-2 text-xs font-bold transition-colors ${
                form.isActive
                  ? "border-green-400 bg-green-50 text-green-700"
                  : "border-border-light bg-bg-light text-text-secondary"
              }`}
            >
              {form.isActive ? "✓ Active (visible in app)" : "Hidden from app"}
            </button>
          </div>
        </div>
      </div>
      <div className="flex gap-2 justify-end pt-2 border-t border-border-light/40">
        <Button variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
        <Button
          size="sm"
          className="px-6"
          onClick={() =>
            onSave({
              name: form.name,
              description: form.description || undefined,
              imageUrl: form.imageUrl || undefined,
              sortOrder: parseInt(form.sortOrder) || 0,
              isActive: form.isActive,
            })
          }
          disabled={!form.name}
        >
          {cat ? "Save Changes" : "Create Category"}
        </Button>
      </div>
    </div>
  );
}
