"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Badge, Input, Select } from "@/components/ui";
import { api } from "@/lib/api/client";
import { toast } from "sonner";
import {
  ArrowLeft, Edit2, Save, X, Shield, Key, UserX, UserCheck,
  Clock, Phone, Mail, Activity, Award,
} from "lucide-react";
import { format } from "date-fns";

const roleBadge: Record<string, { label: string; variant: "primary" | "success" | "warning" | "info" | "danger" }> = {
  SUPER_ADMIN: { label: "Super Admin", variant: "danger" },
  ADMIN: { label: "Admin", variant: "primary" },
  RESTAURANT_OWNER: { label: "Restaurant Owner", variant: "primary" },
  RESTAURANT_MANAGER: { label: "Restaurant Manager", variant: "info" },
  KITCHEN_STAFF: { label: "Kitchen", variant: "warning" },
  DELIVERY_PARTNER: { label: "Delivery", variant: "info" },
  CUSTOMER: { label: "Customer", variant: "success" },
};

interface UserDetail {
  id: string;
  name: string;
  email?: string;
  phone: string;
  role: string;
  isActive: boolean;
  isGoldMember: boolean;
  goldMembershipSource?: string | null;
  goldMembershipActivatedAt?: string | null;
  goldMembershipExpiresAt?: string | null;
  createdAt: string;
  lastLoginAt?: string;
  restaurantId?: string;
  restaurantName?: string;
  activityLog: Array<{ action: string; timestamp: string; details?: string }>;
}

export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [user, setUser] = useState<UserDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({ name: "", email: "", phone: "", role: "" });

  useEffect(() => {
    loadUser();
  }, [params.id]);

  const loadUser = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<any>(`/admin/users/${params.id}`);
      setUser(res.data);
      setEditForm({ name: res.data.name, email: res.data.email || "", phone: res.data.phone, role: res.data.role });
    } catch {
      toast.error("User not found");
      router.push("/admin/users");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      await api.put(`/admin/users/${params.id}`, editForm);
      toast.success("User updated");
      setIsEditing(false);
      loadUser();
    } catch {
      toast.error("Failed to update");
    }
  };

  const toggleStatus = async () => {
    if (!user) return;
    const action = user.isActive ? "deactivate" : "activate";
    if (!confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} this user?`)) return;
    try {
      await api.patch(`/admin/users/${user.id}/status`, { isActive: !user.isActive });
      toast.success(`User ${action}d`);
      loadUser();
    } catch {
      toast.error(`Failed to ${action} user`);
    }
  };

  const toggleGoldMembership = async () => {
    if (!user) return;
    const nextValue = !user.isGoldMember;
    try {
      await api.patch(`/admin/users/${user.id}/gold`, { isGoldMember: nextValue });
      toast.success(`Food4Campus Gold ${nextValue ? "activated" : "removed"}`);
      loadUser();
    } catch {
      toast.error("Only Super Admin can manage Food4Campus Gold subscriptions");
    }
  };

  const handleResetPassword = async () => {
    if (!confirm("Generate a temporary password and revoke existing sessions for this user?")) return;
    try {
      const res = await api.post<any>(`/admin/users/${params.id}/reset-password`);
      const temporaryPassword = res.data?.temporaryPassword;
      toast.success(temporaryPassword ? `Temporary password: ${temporaryPassword}` : "Temporary password generated");
    } catch {
      toast.error("Failed to reset password");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg-light">
        <Header title="User Detail" />
        <div className="p-6 space-y-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-border-light/40 animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (!user) return null;

  const rb = roleBadge[user.role] || { label: user.role, variant: "info" as const };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title={user.name} />
      <div className="p-6 max-w-3xl">
        <PageHeader
          title={user.name}
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Users", href: "/admin/users" },
            { label: user.name },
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
                  <Button variant="outline" size="sm" icon={<ArrowLeft size={16} />} onClick={() => router.push("/admin/users")}>Back</Button>
                </>
              )}
            </div>
          }
        />

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Profile */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-surface-light rounded-xl border border-border-light p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xl">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h2 className="text-lg font-bold">{user.name}</h2>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant={rb.variant}>{rb.label}</Badge>
                    <Badge variant={user.isActive ? "success" : "danger"}>
                      {user.isActive ? "Active" : "Inactive"}
                    </Badge>
                    <Badge variant={user.isGoldMember ? "warning" : "default"}>
                      {user.isGoldMember ? "Food4Campus Gold" : "No Gold"}
                    </Badge>
                  </div>
                </div>
              </div>

              {isEditing ? (
                <div className="grid md:grid-cols-2 gap-4">
                  <Input label="Name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} />
                  <Input label="Phone" value={editForm.phone} onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })} />
                  <Input label="Email" value={editForm.email} onChange={(e) => setEditForm({ ...editForm, email: e.target.value })} type="email" />
                  <Select
                    label="Role"
                    value={editForm.role}
                    onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                    options={[
                      { value: "SUPER_ADMIN", label: "Super Admin" },
                      { value: "ADMIN", label: "Admin" },
                      { value: "RESTAURANT_OWNER", label: "Restaurant Owner" },
                      { value: "RESTAURANT_MANAGER", label: "Restaurant Manager" },
                      { value: "KITCHEN_STAFF", label: "Kitchen Staff" },
                      { value: "DELIVERY_PARTNER", label: "Delivery Partner" },
                      { value: "CUSTOMER", label: "Customer" },
                    ]}
                  />
                </div>
              ) : (
                <div className="space-y-3 text-sm">
                  <div className="flex items-center gap-2"><Phone size={14} className="text-text-secondary" /> {user.phone}</div>
                  {user.email && <div className="flex items-center gap-2"><Mail size={14} className="text-text-secondary" /> {user.email}</div>}
                  {user.restaurantName && (
                    <div className="flex items-center gap-2"><Shield size={14} className="text-text-secondary" /> Assigned to: {user.restaurantName}</div>
                  )}
                  <div className="flex items-center gap-2"><Clock size={14} className="text-text-secondary" /> Joined {format(new Date(user.createdAt), "dd MMM yyyy")}</div>
                  {user.isGoldMember && user.goldMembershipActivatedAt && (
                    <div className="flex items-center gap-2">
                      <Award size={14} className="text-text-secondary" />
                      Gold activated {format(new Date(user.goldMembershipActivatedAt), "dd MMM yyyy")}
                    </div>
                  )}
                  {user.lastLoginAt && (
                    <div className="flex items-center gap-2"><Activity size={14} className="text-text-secondary" /> Last login {format(new Date(user.lastLoginAt), "dd MMM yyyy, hh:mm a")}</div>
                  )}
                </div>
              )}
            </div>

            {/* Activity Log */}
            <div className="bg-surface-light rounded-xl border border-border-light p-6">
              <h3 className="font-bold text-base mb-4 flex items-center gap-2"><Activity size={18} /> Activity Log</h3>
              {user.activityLog && user.activityLog.length > 0 ? (
                <div className="space-y-3">
                  {user.activityLog.slice(0, 20).map((entry, i) => (
                    <div key={i} className="flex gap-3 text-sm">
                      <div className="flex flex-col items-center">
                        <div className="w-2 h-2 rounded-full bg-primary mt-1.5" />
                        {i < user.activityLog.length - 1 && <div className="w-px flex-1 bg-border-light mt-1" />}
                      </div>
                      <div className="pb-3">
                        <p className="font-medium">{entry.action}</p>
                        <p className="text-xs text-text-secondary">{format(new Date(entry.timestamp), "dd MMM, hh:mm a")}</p>
                        {entry.details && <p className="text-xs text-text-secondary mt-0.5">{entry.details}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-text-secondary">No activity recorded</p>
              )}
            </div>
          </div>

          {/* Sidebar actions */}
          <div className="space-y-4">
            <div className="bg-surface-light rounded-xl border border-border-light p-6">
              <h3 className="font-bold text-base mb-4">Actions</h3>
              <div className="space-y-2">
                <Button variant="outline" size="sm" className="w-full justify-start" icon={<Key size={14} />} onClick={handleResetPassword}>
                  Reset Password
                </Button>
                <Button
                  variant={user.isActive ? "danger" : "primary"}
                  size="sm"
                  className="w-full justify-start"
                  icon={user.isActive ? <UserX size={14} /> : <UserCheck size={14} />}
                  onClick={toggleStatus}
                >
                  {user.isActive ? "Deactivate User" : "Activate User"}
                </Button>
                <Button
                  variant={user.isGoldMember ? "outline" : "primary"}
                  size="sm"
                  className="w-full justify-start"
                  icon={<Award size={14} />}
                  onClick={toggleGoldMembership}
                >
                  {user.isGoldMember ? "Remove Food4Campus Gold" : "Activate Food4Campus Gold"}
                </Button>
              </div>
            </div>

            {/* Permissions summary */}
            <div className="bg-surface-light rounded-xl border border-border-light p-6">
              <h3 className="font-bold text-base mb-3 flex items-center gap-2"><Shield size={16} /> Permissions</h3>
              <div className="space-y-1.5 text-xs">
                {user.role === "SUPER_ADMIN" && (
                  <>
                    <p className="text-text-secondary">Full platform access</p>
                    <p className="text-text-secondary">Manage all restaurants, users & settings</p>
                  </>
                )}
                {user.role === "ADMIN" && (
                  <>
                    <p className="text-text-secondary">Platform admin access</p>
                    <p className="text-text-secondary">Manage restaurants, users & settings</p>
                    <p className="text-text-secondary">View reports & analytics</p>
                  </>
                )}
                {(user.role === "RESTAURANT_OWNER" || user.role === "RESTAURANT_MANAGER") && (
                  <>
                    <p className="text-text-secondary">Restaurant dashboard access</p>
                    <p className="text-text-secondary">Manage outlet orders, menu & staff</p>
                    <p className="text-text-secondary">View outlet reports & reviews</p>
                  </>
                )}
                {user.role === "KITCHEN_STAFF" && (
                  <>
                    <p className="text-text-secondary">Kitchen display access</p>
                    <p className="text-text-secondary">Accept & prepare orders</p>
                    <p className="text-text-secondary">Update order status</p>
                  </>
                )}
                {user.role === "DELIVERY_PARTNER" && (
                  <>
                    <p className="text-text-secondary">Delivery dashboard access</p>
                    <p className="text-text-secondary">Accept & deliver orders</p>
                    <p className="text-text-secondary">View earnings</p>
                  </>
                )}
                {user.role === "CUSTOMER" && (
                  <>
                    <p className="text-text-secondary">Customer app access</p>
                    <p className="text-text-secondary">Browse & place orders</p>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
