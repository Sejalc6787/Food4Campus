"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Badge, Select, EmptyState } from "@/components/ui";
import { DataTable } from "@/components/ui/data-table";
import { Modal } from "@/components/ui/modal";
import { useAdminStore, type AdminUser } from "@/lib/stores/admin-store";
import { Search, Plus, Edit2, Shield, UserCheck, UserX, Award } from "lucide-react";
import { toast } from "sonner";

const roleBadge: Record<string, { label: string; variant: "primary" | "success" | "warning" | "info" | "danger" }> = {
  SUPER_ADMIN: { label: "Super Admin", variant: "danger" },
  ADMIN: { label: "Admin", variant: "primary" },
  KITCHEN_STAFF: { label: "Kitchen", variant: "warning" },
  DELIVERY_PARTNER: { label: "Delivery", variant: "info" },
  CUSTOMER: { label: "Customer", variant: "success" },
};

export default function AdminUsersPage() {
  const { users, isLoading, fetchUsers, updateUserStatus, updateUserRole, updateUserGoldMembership } = useAdminStore();
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [editingUser, setEditingUser] = useState<AdminUser | null>(null);
  const [newRole, setNewRole] = useState("");

  useEffect(() => {
    fetchUsers();
  }, []);

  const filtered = users.filter((u) => {
    const matchSearch = (u.name || "").toLowerCase().includes(search.toLowerCase()) ||
      (u.email || "").toLowerCase().includes(search.toLowerCase()) ||
      (u.phone || "").includes(search);
    const matchRole = roleFilter === "ALL" || u.role === roleFilter;
    return matchSearch && matchRole;
  });

  const handleRoleChange = async () => {
    if (editingUser && newRole) {
      await updateUserRole(editingUser.id, newRole);
      setEditingUser(null);
    }
  };

  const handleGoldChange = async (user: AdminUser) => {
    const nextValue = !user.isGoldMember;
    try {
      await updateUserGoldMembership(user.id, nextValue);
      toast.success(`Food4Campus Gold ${nextValue ? "activated" : "removed"} for ${user.name || user.phone}`);
    } catch {
      toast.error("Only Super Admin can manage Food4Campus Gold subscriptions");
    }
  };

  const columns = [
    {
      key: "name" as const,
      header: "User",
      sortable: true,
      render: (u: AdminUser) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
            {(u.name || "?").charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="text-sm font-medium">{u.name || <span className="text-text-secondary italic">No name</span>}</p>
            <p className="text-xs text-text-secondary">{u.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "phone" as const,
      header: "Phone",
      render: (u: AdminUser) => <span className="text-sm">{u.phone}</span>,
    },
    {
      key: "role" as const,
      header: "Role",
      render: (u: AdminUser) => {
        const b = roleBadge[u.role] || { label: u.role, variant: "default" as const };
        return <Badge variant={b.variant}>{b.label}</Badge>;
      },
    },
    {
      key: "isActive" as const,
      header: "Status",
      render: (u: AdminUser) => (
        <Badge variant={u.isActive ? "success" : "danger"}>
          {u.isActive ? "Active" : "Blocked"}
        </Badge>
      ),
    },
    {
      key: "isGoldMember" as const,
      header: "Food4Campus Gold",
      render: (u: AdminUser) => (
        <Badge variant={u.isGoldMember ? "warning" : "default"}>
          {u.isGoldMember ? "Gold Active" : "Not Gold"}
        </Badge>
      ),
    },
    {
      key: "createdAt" as const,
      header: "Joined",
      sortable: true,
      render: (u: AdminUser) => (
        <span className="text-xs text-text-secondary">
          {new Date(u.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "id" as const,
      header: "Actions",
      render: (u: AdminUser) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => updateUserStatus(u.id, !u.isActive)}
            className={`text-xs font-medium flex items-center gap-1 ${u.isActive ? "text-danger" : "text-green-600"}`}
            title={u.isActive ? "Block" : "Unblock"}
          >
            {u.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
          </button>
          <button
            onClick={() => { setEditingUser(u); setNewRole(u.role); }}
            className="text-primary hover:underline text-xs font-medium flex items-center gap-1"
          >
            <Shield size={14} /> Role
          </button>
          <button
            onClick={() => handleGoldChange(u)}
            className={`text-xs font-medium flex items-center gap-1 ${u.isGoldMember ? "text-amber-700" : "text-primary"}`}
            title={u.isGoldMember ? "Remove Food4Campus Gold" : "Activate Food4Campus Gold"}
          >
            <Award size={14} /> {u.isGoldMember ? "Remove Gold" : "Gold"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Users" />
      <div className="p-6">
        <PageHeader
          title="User Management"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Users" }]}
        />

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              placeholder="Search users..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border-light focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none"
            />
          </div>
          <Select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            options={[
              { value: "ALL", label: "All Roles" },
              { value: "SUPER_ADMIN", label: "Super Admin" },
              { value: "ADMIN", label: "Admin" },
              { value: "KITCHEN_STAFF", label: "Kitchen Staff" },
              { value: "DELIVERY_PARTNER", label: "Delivery Partner" },
              { value: "CUSTOMER", label: "Customer" },
            ]}
          />
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          isLoading={isLoading}
          emptyMessage="No users found"
          pageSize={20}
        />
      </div>

      {/* Change Role Modal */}
      <Modal isOpen={!!editingUser} onClose={() => setEditingUser(null)} title="Change User Role">
        {editingUser && (
          <div className="space-y-4">
            <div>
              <p className="text-sm mb-1">
                <span className="font-medium">{editingUser.name}</span>
                <span className="text-text-secondary"> ({editingUser.email})</span>
              </p>
            </div>
            <Select
              label="Role"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value)}
              options={[
                { value: "CUSTOMER", label: "Customer" },
                { value: "KITCHEN_STAFF", label: "Kitchen Staff" },
                { value: "DELIVERY_PARTNER", label: "Delivery Partner" },
                { value: "ADMIN", label: "Admin" },
                { value: "SUPER_ADMIN", label: "Super Admin" },
              ]}
            />
            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={() => setEditingUser(null)}>Cancel</Button>
              <Button onClick={handleRoleChange}>Update Role</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
