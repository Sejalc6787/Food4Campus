"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Badge, Input, EmptyState, ImageUpload } from "@/components/ui";
import { Modal } from "@/components/ui/modal";
import { useTenant } from "@/lib/whitelabel";
import { api } from "@/lib/api/client";
import {
  Plus, Search, Edit2, Trash2, ToggleLeft, ToggleRight,
  ChevronDown, ChevronRight, GripVertical,
} from "lucide-react";

interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  discountedPrice?: number;
  image?: string;
  imageUrl?: string;
  isAvailable: boolean;
  isVeg: boolean;
  spiceLevel?: number;
  isPopular?: boolean;
  isBestSeller?: boolean;
  preparationTime: number;
  categoryId: string;
}

interface Category {
  id: string;
  name: string;
  sortOrder: number;
  items: MenuItem[];
  imageUrl?: string;
}

export default function MenuManagementPage() {
  const tenant = useTenant();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set());
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<{ id?: string; name: string; imageUrl?: string } | null>(null);
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);

  useEffect(() => {
    loadMenu();
  }, []);

  const loadMenu = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<Record<string, unknown>>("/restaurant/menu");
      const resAny = res as Record<string, unknown>;
      const nested = resAny.data as Record<string, unknown> | undefined;
      const data = (nested?.categories || resAny.categories || nested || []) as Category[];
      setCategories(Array.isArray(data) ? data : []);
      setExpandedCats(new Set(data.map((c: Category) => c.id)));
    } catch {
      setCategories([]);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleCategory = (id: string) => {
    setExpandedCats((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleAvailability = async (item: MenuItem) => {
    try {
      await api.patch(`/restaurant/menu/items/${item.id}/availability`, { isAvailable: !item.isAvailable });
      loadMenu();
    } catch {}
  };

  const handleSaveItem = async (formData: Record<string, string>) => {
    try {
      const body = {
        name: formData.name,
        description: formData.description,
        imageUrl: formData.imageUrl || undefined,
        price: parseFloat(formData.price),
        discountedPrice: formData.discountedPrice ? parseFloat(formData.discountedPrice) : undefined,
        prepTimeMinutes: parseInt(formData.preparationTime),
        isVeg: formData.isVeg === "true",
        spiceLevel: parseInt(formData.spiceLevel || "0"),
        isPopular: formData.isPopular === "true",
        isBestSeller: formData.isBestSeller === "true",
        categoryId: formData.categoryId,
      };
      if (editingItem?.id) {
        await api.patch(`/restaurant/menu/items/${editingItem.id}`, body);
      } else {
        await api.post("/restaurant/menu/items", body);
      }
      setIsModalOpen(false);
      setEditingItem(null);
      loadMenu();
    } catch {}
  };

  const handleDeleteItem = async (id: string) => {
    if (!confirm("Delete this item?")) return;
    try {
      await api.delete(`/restaurant/menu/items/${id}`);
      loadMenu();
    } catch {}
  };

  const handleSaveCategory = async () => {
    if (!editingCategory) return;
    try {
      const body = { 
        name: editingCategory.name,
        imageUrl: editingCategory.imageUrl || undefined,
      };
      if (editingCategory.id) {
        await api.patch(`/restaurant/menu/categories/${editingCategory.id}`, body);
      } else {
        const res = await api.post<{ data: { id: string } }>("/restaurant/menu/categories", body);
        // If first category, might want to expand it
        if (res.data?.id) setExpandedCats(prev => new Set([...Array.from(prev), res.data.id]));
      }
      setIsCatModalOpen(false);
      setEditingCategory(null);
      loadMenu();
    } catch {}
  };

  const cs = tenant.locale.currencySymbol;

  const filteredCategories = categories.map((cat) => ({
    ...cat,
    items: cat.items.filter((item) =>
      item.name.toLowerCase().includes(search.toLowerCase())
    ),
  }));

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Menu Management" />
      <div className="p-4 sm:p-6">
        <PageHeader
          title="Menu"
          breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Menu" }]}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={<Plus size={16} />}
                onClick={() => { setEditingCategory({ name: "" }); setIsCatModalOpen(true); }}
              >
                New Category
              </Button>
              <Button
                size="sm"
                icon={<Plus size={16} />}
                onClick={() => { setEditingItem({ id: "", name: "", description: "", price: 0, isAvailable: true, isVeg: true, preparationTime: 15, categoryId: categories[0]?.id || "", imageUrl: "" }); setIsModalOpen(true); }}
              >
                New Item
              </Button>
            </div>
          }
        />

        {/* Search */}
        <div className="relative max-w-sm mb-6">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
          <input
            type="text"
            placeholder="Search menu items..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border-light focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none"
          />
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-32 rounded-xl bg-border-light/40 animate-pulse" />
            ))}
          </div>
        ) : filteredCategories.length === 0 ? (
          <EmptyState
            title="No menu items"
            description="Start building your menu by adding categories and items"
            action={<Button size="sm" icon={<Plus size={16} />} onClick={() => { setEditingCategory({ name: "" }); setIsCatModalOpen(true); }}>Add Category</Button>}
          />
        ) : (
          <div className="space-y-4">
            {filteredCategories.map((category) => (
              <div key={category.id} className="bg-surface-light rounded-xl border border-border-light overflow-hidden">
                {/* Category header */}
                <div className="flex items-center gap-3 p-4">
                  <button
                    type="button"
                    className="flex flex-1 items-center gap-3 text-left hover:text-primary transition-colors"
                    onClick={() => toggleCategory(category.id)}
                  >
                    {expandedCats.has(category.id) ? <ChevronDown size={18} /> : <ChevronRight size={18} />}
                    <h3 className="font-semibold">{category.name}</h3>
                    <Badge variant="default">{category.items.length}</Badge>
                  </button>
                  <button
                    type="button"
                    onClick={() => { setEditingCategory({ id: category.id, name: category.name, imageUrl: category.imageUrl }); setIsCatModalOpen(true); }}
                    className="text-xs text-primary hover:underline"
                  >
                    Edit
                  </button>
                </div>

                {/* Items */}
                {expandedCats.has(category.id) && (
                  <div className="border-t border-border-light divide-y divide-border-light">
                    {category.items.map((item) => (
                      <div key={item.id} className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:p-4">
                        <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                          <GripVertical size={16} className="hidden sm:block text-text-secondary cursor-grab shrink-0" />
                          {/* Veg/Non-veg indicator */}
                          <div className={`mt-0.5 sm:mt-0 w-5 h-5 border-2 rounded flex items-center justify-center shrink-0 ${item.isVeg ? "border-green-600" : "border-red-600"}`}>
                            <div className={`w-2.5 h-2.5 rounded-full ${item.isVeg ? "bg-green-600" : "bg-red-600"}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{item.name}</p>
                            {item.description && (
                              <p className="text-xs text-text-secondary line-clamp-2 sm:truncate">{item.description}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-between sm:justify-end gap-3 sm:gap-4 pl-8 sm:pl-0 shrink-0">
                          <div className="flex items-center gap-3">
                            <span className="text-sm font-semibold whitespace-nowrap">{cs}{item.price}</span>
                            <span className="text-xs text-text-secondary whitespace-nowrap">{item.preparationTime} min</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              aria-label={item.isAvailable ? "Mark unavailable" : "Mark available"}
                              onClick={() => toggleAvailability(item)}
                              className={item.isAvailable ? "text-green-600" : "text-text-secondary"}
                            >
                              {item.isAvailable ? <ToggleRight size={24} /> : <ToggleLeft size={24} />}
                            </button>
                            <button
                              type="button"
                              aria-label="Edit item"
                              onClick={() => { setEditingItem(item); setIsModalOpen(true); }}
                              className="p-1 text-text-secondary hover:text-primary"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              type="button"
                              aria-label="Delete item"
                              onClick={() => handleDeleteItem(item.id)}
                              className="p-1 text-text-secondary hover:text-danger"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                    {category.items.length === 0 && (
                      <div className="p-6 text-center text-sm text-text-secondary">No items in this category</div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Item Edit Modal */}
      <Modal isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setEditingItem(null); }} title={editingItem?.id ? "Edit Item" : "Add Item"}>
        <ItemForm item={editingItem} categories={categories} currencySymbol={cs} onSave={handleSaveItem} onCancel={() => { setIsModalOpen(false); setEditingItem(null); }} />
      </Modal>

      {/* Category Modal */}
      <Modal isOpen={isCatModalOpen} onClose={() => { setIsCatModalOpen(false); setEditingCategory(null); }} title={editingCategory?.id ? "Edit Category" : "New Category"}>
        <div className="space-y-4">
          <Input
            label="Category Name"
            value={editingCategory?.name || ""}
            onChange={(e) => setEditingCategory((prev) => prev ? { ...prev, name: e.target.value } : null)}
          />
          <ImageUpload
            label="Category Image"
            value={editingCategory?.imageUrl || ""}
            onChange={(url) => setEditingCategory((prev) => prev ? { ...prev, imageUrl: url } : null)}
            hint="Display icon/image for the category"
          />
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => { setIsCatModalOpen(false); setEditingCategory(null); }}>Cancel</Button>
            <Button onClick={handleSaveCategory}>Save</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function ItemForm({
  item,
  categories,
  currencySymbol,
  onSave,
  onCancel,
}: {
  item: MenuItem | null;
  categories: Category[];
  currencySymbol: string;
  onSave: (data: Record<string, string>) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    name: item?.name || "",
    description: item?.description || "",
    imageUrl: item?.imageUrl || item?.image || "",
    price: String(item?.price || ""),
    discountedPrice: String(item?.discountedPrice || ""),
    preparationTime: String(item?.preparationTime || "15"),
    isVeg: String(item?.isVeg ?? true),
    spiceLevel: String(item?.spiceLevel || "0"),
    isPopular: String(item?.isPopular ?? false),
    isBestSeller: String(item?.isBestSeller ?? false),
    categoryId: item?.categoryId || categories[0]?.id || "",
  });

  return (
    <div className="space-y-4">
      <Input label="Item Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      <ImageUpload
        label="Item Image"
        value={form.imageUrl}
        onChange={(url) => setForm({ ...form, imageUrl: url })}
        hint="Upload from gallery or paste a URL"
      />
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <Input label={`Price (${currencySymbol})`} type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
        <Input label={`Discounted Price`} placeholder="Optional" type="number" value={form.discountedPrice} onChange={(e) => setForm({ ...form, discountedPrice: e.target.value })} />
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <Input label="Prep (min)" type="number" value={form.preparationTime} onChange={(e) => setForm({ ...form, preparationTime: e.target.value })} />
        <div>
          <label className="block text-sm font-medium mb-1">Spice Level</label>
          <select value={form.spiceLevel} onChange={(e) => setForm({ ...form, spiceLevel: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-border-light bg-surface-light focus:border-primary outline-none">
            <option value="0">0 - None</option><option value="1">1 - Mild</option><option value="2">2 - Medium</option><option value="3">3 - Hot</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Diet Type</label>
          <select value={form.isVeg} onChange={(e) => setForm({ ...form, isVeg: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-border-light bg-surface-light focus:border-primary outline-none">
            <option value="true">Veg</option><option value="false">Non-Veg</option>
          </select>
        </div>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="sm:col-span-2">
          <label className="block text-sm font-medium mb-1">Category</label>
          <select value={form.categoryId} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} className="w-full px-3 py-2 text-sm rounded-lg border border-border-light bg-surface-light focus:border-primary outline-none">
            {categories.map((c) => (<option key={c.id} value={c.id}>{c.name}</option>))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1 pb-1">Special Tags</label>
          <div className="flex flex-col gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isPopular === "true"} onChange={(e) => setForm({...form, isPopular: String(e.target.checked)})} className="accent-primary" />
              <span className="text-xs font-medium">Popular Item</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.isBestSeller === "true"} onChange={(e) => setForm({...form, isBestSeller: String(e.target.checked)})} className="accent-primary" />
              <span className="text-xs font-medium">Best Seller</span>
            </label>
          </div>
        </div>
      </div>
      <div className="flex gap-2 justify-end pt-2">
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
        <Button onClick={() => onSave(form)}>Save Item</Button>
      </div>
    </div>
  );
}
