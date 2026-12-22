"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Badge } from "@/components/ui";
import { Modal } from "@/components/ui/modal";
import { api } from "@/lib/api/client";
import { toast } from "sonner";
import { Edit2, Shield, Users, Check } from "lucide-react";

const ALL_PERMISSIONS = [
  { group: "Dashboard", perms: ["dashboard.view"] },
  { group: "Applications", perms: ["applications.review"] },
  { group: "Restaurants", perms: ["restaurants.manage"] },
  { group: "Menu", perms: ["menu.manage"] },
  { group: "Orders", perms: ["orders.manage", "dispatch.manage", "refunds.manage"] },
  { group: "Delivery", perms: ["deliverymen.manage"] },
  { group: "Campaigns", perms: ["campaigns.manage"] },
  { group: "Finance", perms: ["finance.manage"] },
  { group: "Reports", perms: ["reports.view"] },
  { group: "Settings", perms: ["settings.manage", "roles.manage"] },
];

interface Role {
  id: string;
  name: string;
  description?: string;
  permissions: string[];
  userCount: number;
  isSystem: boolean;
}

export default function AdminRolesPage() {
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Role | null>(null);
  const [form, setForm] = useState({ name: "", description: "" });
  const [selectedPerms, setSelectedPerms] = useState<string[]>([]);

  useEffect(() => {
    loadRoles();
  }, []);

  const loadRoles = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<{ data?: Role[] }>("/admin/roles");
      setRoles(Array.isArray(res.data) ? res.data : []);
    } catch {
      setRoles([]);
    } finally {
      setIsLoading(false);
    }
  };

  const openEdit = async (role: Role) => {
    setEditing(role);
    setForm({ name: role.name, description: role.description || "" });
    try {
      const res = await api.get<any>(`/admin/roles/${role.id}/permissions`);
      const saved = res.data?.permissions?.map((item: { permission: string }) => item.permission) || [];
      setSelectedPerms(saved.length > 0 ? saved : [...(role.permissions || [])]);
    } catch {
      setSelectedPerms([...(role.permissions || [])]);
    }
    setShowModal(true);
  };

  const togglePerm = (perm: string) => {
    setSelectedPerms((prev) => prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]);
  };

  const toggleGroup = (perms: string[]) => {
    const allSelected = perms.every((p) => selectedPerms.includes(p));
    if (allSelected) {
      setSelectedPerms((prev) => prev.filter((p) => !perms.includes(p)));
    } else {
      setSelectedPerms((prev) => [...new Set([...prev, ...perms])]);
    }
  };

  const handleSave = async () => {
    if (!form.name) { toast.error("Role name is required"); return; }
    try {
      if (!editing) return;
      await api.put(`/admin/roles/${editing.id}`, { ...form, permissions: selectedPerms });
      await api.put(`/admin/roles/${editing.id}/permissions`, { permissions: selectedPerms });
      toast.success("Role permissions updated");
      setShowModal(false);
      loadRoles();
    } catch {
      toast.error("Failed to save role");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this role? Users with this role will need to be reassigned.")) return;
    try {
      await api.delete(`/admin/roles/${id}`);
      toast.success("Role deleted");
      loadRoles();
    } catch {
      toast.error("Failed to delete role");
    }
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Roles & Permissions" />
      <div className="p-6">
        <PageHeader
          title="Roles & Permissions"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Roles" }]}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" icon={<Users size={16} />} onClick={() => window.location.href = "/admin/users"}>
                Manage Users
              </Button>
            </div>
          }
        />

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 rounded-xl bg-border-light/40 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            {roles.map((role) => (
              <div key={role.id} className="bg-surface-light rounded-xl border border-border-light p-5 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Shield size={18} className="text-primary" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-0.5">
                      <p className="font-semibold text-sm">{role.name}</p>
                      {role.isSystem && <Badge variant="info">System</Badge>}
                    </div>
                    {role.description && <p className="text-xs text-text-secondary">{role.description}</p>}
                    <div className="flex gap-3 mt-1 text-xs text-text-secondary">
                      <span>{role.permissions.length} permissions</span>
                      <span className="flex items-center gap-1"><Users size={10} /> {role.userCount} users</span>
                    </div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" onClick={() => openEdit(role)}><Edit2 size={16} /></Button>
                </div>
              </div>
            ))}
          </div>
        )}


        {/* Role details modal */}
        {/* Role details modal */}
        {/* Role details modal */}
        <Modal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          title={editing ? `Edit: ${editing.name}` : "Role Permissions"}
          size="xl"
        >
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
              <div>
                <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-text-secondary">Role Name</label>
                <input
                  className="w-full rounded-lg border border-border-light bg-bg-light px-3 py-2 text-sm outline-none transition-colors focus:border-primary"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Manager"
                  disabled={!!editing}
                />
              </div>
              <div>
                <label className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-text-secondary">Description</label>
                <input
                  className="w-full rounded-lg border border-border-light bg-bg-light px-3 py-2 text-sm outline-none transition-colors focus:border-primary"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Responsibilities..."
                />
              </div>
            </div>

            <div className="border-t border-border-light/60 pt-4">
              <div className="space-y-3 max-h-[min(62vh,720px)] overflow-y-auto pr-1.5 custom-scrollbar">
                {ALL_PERMISSIONS.map((group) => (
                  <div key={group.group} className="rounded-xl border border-border-light/60 bg-bg-light/30 p-3">
                    <div className="mb-2 flex items-center justify-between gap-3 px-0.5">
                      <span className="text-xs font-bold uppercase tracking-[0.22em] text-text-secondary/80">{group.group}</span>
                      <button 
                        onClick={() => toggleGroup(group.perms)}
                        className="shrink-0 text-xs font-bold text-primary/80 transition-colors hover:text-primary"
                      >
                        {group.perms.every(p => selectedPerms.includes(p)) ? "Deselect" : "Select All"}
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {group.perms.map((perm) => (
                        <button
                          key={perm}
                          onClick={() => togglePerm(perm)}
                          className={`flex min-h-11 items-center gap-2 rounded-lg border px-3 py-2 text-left transition-all ${
                            selectedPerms.includes(perm)
                              ? "bg-primary border-primary text-white shadow-sm"
                              : "bg-surface-light border-border-light/50 text-text-secondary hover:border-primary/40"
                          }`}
                        >
                          <div className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border ${
                            selectedPerms.includes(perm) ? "bg-white border-white" : "border-border-light bg-bg-light"
                          }`}>
                            {selectedPerms.includes(perm) && <Check size={10} strokeWidth={4} className="text-primary" />}
                          </div>
                          <span className="truncate text-sm font-semibold uppercase tracking-wide">{perm.split(".")[1]}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-border-light/60 pt-4">
              <Button variant="ghost" size="sm" onClick={() => setShowModal(false)}>Cancel</Button>
              <Button size="sm" className="px-6" onClick={handleSave}>Save Changes</Button>
            </div>
          </div>
        </Modal>
      </div>
    </div>
  );
}
