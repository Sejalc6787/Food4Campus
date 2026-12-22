"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Badge, Input, ImageUpload, Select } from "@/components/ui";
import { Modal } from "@/components/ui/modal";
import { api } from "@/lib/api/client";
import { toast } from "sonner";
import {
  Plus, Edit2, Trash2, Image as ImageIcon, Calendar, Link2, GripVertical, Eye, EyeOff,
} from "lucide-react";

interface Promotion {
  id: string;
  title: string;
  type: "STANDARD" | "DEAL_OF_THE_DAY" | "SPECIAL_OFFER";
  description?: string;
  imageUrl?: string;
  linkUrl?: string;
  menuItemId?: string | null;
  menuItem?: {
    id: string;
    name: string;
    restaurantId: string;
  } | null;
  position: number;
  displayDurationSeconds?: number;
  isActive: boolean;
  startDate?: string;
  endDate?: string;
  createdAt: string;
}

interface MenuItemOption {
  id: string;
  name: string;
}

interface PromotionListResponse {
  data: Promotion[];
}

interface MenuItemsResponse {
  data: MenuItemOption[];
}

export default function AdminPromotionsPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItemOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Promotion | null>(null);
  const [form, setForm] = useState({
    title: "",
    type: "STANDARD",
    description: "",
    linkUrl: "",
    menuItemId: "",
    displayDurationSeconds: "4",
    startDate: "",
    endDate: "",
  });
  const [hasEndDate, setHasEndDate] = useState(true);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);

  useEffect(() => {
    loadPromotions();
    loadMenuItems();
  }, []);

  const loadPromotions = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<PromotionListResponse>("/admin/promotions");
      setPromotions(res.data || []);
    } catch {
      setPromotions([]);
    } finally {
      setIsLoading(false);
    }
  };

  const loadMenuItems = async () => {
    try {
      const res = await api.get<MenuItemsResponse>("/admin/menu/items");
      setMenuItems((res.data || []).map((item) => ({ id: item.id, name: item.name })));
    } catch {
      setMenuItems([]);
    }
  };

  const openCreateModal = () => {
    setEditing(null);
    setForm({
      title: "",
      type: "STANDARD",
      description: "",
      linkUrl: "",
      menuItemId: "",
      displayDurationSeconds: "4",
      startDate: "",
      endDate: "",
    });
    setHasEndDate(false);
    setBannerPreview(null);
    setShowModal(true);
  };

  const openEditModal = (promo: Promotion) => {
    setEditing(promo);
    setForm({
      title: promo.title,
      type: promo.type || "STANDARD",
      description: promo.description || "",
      linkUrl: promo.linkUrl || "",
      menuItemId: promo.menuItemId || "",
      displayDurationSeconds: String(promo.displayDurationSeconds ?? 4),
      startDate: promo.startDate?.split("T")[0] || "",
      endDate: promo.endDate?.split("T")[0] || "",
    });
    setHasEndDate(Boolean(promo.endDate));
    setBannerPreview(promo.imageUrl || null);
    setShowModal(true);
  };

  const handleSave = async () => {
    const payload = {
      ...form,
      imageUrl: bannerPreview,
      linkUrl: form.linkUrl || undefined,
      menuItemId: form.menuItemId || null,
      displayDurationSeconds: Math.max(1, Number(form.displayDurationSeconds) || 4),
      startDate: form.startDate || null,
      endDate: hasEndDate ? (form.endDate || null) : null,
    };
    try {
      if (editing) {
        await api.put(`/admin/promotions/${editing.id}`, payload);
        toast.success("Promotion updated");
      } else {
        await api.post("/admin/promotions", payload);
        toast.success("Promotion created");
      }
      setShowModal(false);
      loadPromotions();
    } catch {
      toast.error("Failed to save promotion");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this promotion?")) return;
    try {
      await api.delete(`/admin/promotions/${id}`);
      toast.success("Promotion deleted");
      loadPromotions();
    } catch {
      toast.error("Failed to delete");
    }
  };

  const toggleActive = async (promo: Promotion) => {
    try {
      await api.patch(`/admin/promotions/${promo.id}/status`, { isActive: !promo.isActive });
      toast.success(promo.isActive ? "Promotion hidden" : "Promotion visible");
      loadPromotions();
    } catch {
      toast.error("Failed to update");
    }
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Promotions" />
      <div className="p-6">
        <PageHeader
          title="Banners & Promotions"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Promotions" }]}
          actions={<Button size="sm" icon={<Plus size={16} />} onClick={openCreateModal}>Add Promotion</Button>}
        />

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-24 rounded-xl bg-border-light/40 animate-pulse" />
            ))}
          </div>
        ) : promotions.length === 0 ? (
          <div className="bg-surface-light rounded-xl border border-border-light p-12 text-center text-text-secondary">
            <ImageIcon size={32} className="mx-auto mb-3 opacity-50" />
            <p className="font-medium">No promotions yet</p>
            <p className="text-xs mt-1">Create banners to promote offers on the customer app</p>
            <Button size="sm" className="mt-4" onClick={openCreateModal}>Create First Promotion</Button>
          </div>
        ) : (
          <div className="space-y-3">
            {promotions.map((promo) => (
              <div key={promo.id} className="bg-surface-light rounded-xl border border-border-light p-5 flex items-center gap-4">
                <div className="cursor-grab text-text-secondary"><GripVertical size={16} /></div>
                <div className="w-24 h-14 rounded-lg bg-bg-light border border-border-light flex items-center justify-center overflow-hidden flex-shrink-0">
                  {promo.imageUrl ? (
                    <img src={promo.imageUrl} alt={promo.title} className="w-full h-full object-cover" />
                  ) : (
                    <ImageIcon size={20} className="text-text-secondary/40" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <p className="font-semibold text-sm truncate">{promo.title}</p>
                    <Badge variant="info">{promo.type.replaceAll("_", " ")}</Badge>
                    <Badge variant={promo.isActive ? "success" : "danger"}>
                      {promo.isActive ? "Active" : "Hidden"}
                    </Badge>
                  </div>
                  {promo.description && <p className="text-xs text-text-secondary truncate">{promo.description}</p>}
                  <div className="flex gap-4 mt-1 text-xs text-text-secondary">
                    {(promo.linkUrl || promo.menuItemId) && (
                      <span className="flex items-center gap-1">
                        <Link2 size={10} />
                        {promo.menuItem?.name ? `Linked to ${promo.menuItem.name}` : "Linked"}
                      </span>
                    )}
                    {promo.startDate && (
                      <span className="flex items-center gap-1">
                        <Calendar size={10} /> {new Date(promo.startDate).toLocaleDateString()} - {promo.endDate ? new Date(promo.endDate).toLocaleDateString() : "Ongoing"}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => toggleActive(promo)}>
                    {promo.isActive ? <EyeOff size={16} /> : <Eye size={16} />}
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => openEditModal(promo)}><Edit2 size={16} /></Button>
                  <Button variant="ghost" size="sm" onClick={() => handleDelete(promo.id)}><Trash2 size={16} className="text-red-500" /></Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Create/Edit Modal */}
        <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editing ? "Edit Promotion" : "Create Promotion"}>
          <div className="space-y-4">
            <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Optional title" />
            <Select
              label="Promotion Type"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as "STANDARD" | "DEAL_OF_THE_DAY" | "SPECIAL_OFFER" })}
              options={[
                { value: "STANDARD", label: "Standard Banner" },
                { value: "DEAL_OF_THE_DAY", label: "Deal of the Day" },
                { value: "SPECIAL_OFFER", label: "Special Offer" },
              ]}
            />
            <div>
              <label className="text-sm font-medium text-text-primary block mb-1.5">Description</label>
              <textarea
                className="w-full rounded-lg border border-border-light px-3 py-2 text-sm min-h-[60px] focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Promotion details"
              />
            </div>
            <ImageUpload
              label="Banner Image"
              value={bannerPreview || ""}
              onChange={(url) => setBannerPreview(url)}
              onClear={() => setBannerPreview(null)}
              hint="Wide banner image recommended (16:9)"
              previewHeight="h-28"
            />
            <Select
              label="Linked Food Item"
              value={form.menuItemId}
              onChange={(e) => setForm({ ...form, menuItemId: e.target.value })}
              placeholder="Choose a menu item"
              options={menuItems.map((item) => ({ value: item.id, label: item.name }))}
            />
            <Input
              label="Auto Slide (seconds)"
              type="number"
              min="1"
              value={form.displayDurationSeconds}
              onChange={(e) => setForm({ ...form, displayDurationSeconds: e.target.value })}
              placeholder="4"
            />
            <Input label="Link URL" value={form.linkUrl} onChange={(e) => setForm({ ...form, linkUrl: e.target.value })} placeholder="https://..." />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Start Date" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
              <div className="space-y-2">
                <Input
                  label="End Date"
                  type="date"
                  value={form.endDate}
                  disabled={!hasEndDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
                <label className="flex items-center gap-2 text-xs text-text-secondary">
                  <input
                    type="checkbox"
                    checked={!hasEndDate}
                    onChange={(e) => setHasEndDate(!e.target.checked)}
                  />
                  No end date
                </label>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setShowModal(false)}>Cancel</Button>
              <Button onClick={handleSave}>{editing ? "Update" : "Create"}</Button>
            </div>
          </div>
        </Modal>
      </div>
    </div>
  );
}
