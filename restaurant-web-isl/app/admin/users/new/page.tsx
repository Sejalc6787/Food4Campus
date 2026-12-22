"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Input, Select } from "@/components/ui";
import { api } from "@/lib/api/client";
import { toast } from "sonner";
import { ArrowLeft, Save, Mail } from "lucide-react";

export default function NewUserPage() {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [sendInvite, setSendInvite] = useState(true);
  const [restaurants, setRestaurants] = useState<Array<{ id: string; name: string }>>([]);
  const [form, setForm] = useState({
    name: "", email: "", phone: "", role: "ADMIN", restaurantId: "", password: "",
  });

  useEffect(() => {
    api.get<any>("/admin/restaurants?limit=100").then((res) => {
      setRestaurants(res.data?.restaurants || res.data || []);
    }).catch(() => {});
  }, []);

  const update = (key: string, value: string) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.phone) {
      toast.error("Name and phone are required");
      return;
    }
    setIsSaving(true);
    try {
      await api.post("/admin/users", { ...form, sendInvite });
      toast.success("User created successfully");
      router.push("/admin/users");
    } catch {
      toast.error("Failed to create user");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Create User" />
      <div className="p-6 max-w-2xl">
        <PageHeader
          title="Create New User"
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Users", href: "/admin/users" },
            { label: "New" },
          ]}
          actions={
            <Button variant="outline" size="sm" icon={<ArrowLeft size={16} />} onClick={() => router.push("/admin/users")}>Back</Button>
          }
        />

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h2 className="font-bold text-base mb-4">User Details</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <Input label="Full Name *" value={form.name} onChange={(e) => update("name", e.target.value)} placeholder="John Doe" />
              <Input label="Phone *" value={form.phone} onChange={(e) => update("phone", e.target.value)} placeholder="+91 9876543210" />
              <Input label="Email" value={form.email} onChange={(e) => update("email", e.target.value)} placeholder="john@example.com" type="email" />
              <Input label="Password" value={form.password} onChange={(e) => update("password", e.target.value)} placeholder="Temporary password" type="password" />
            </div>
          </section>

          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h2 className="font-bold text-base mb-4">Role & Assignment</h2>
            <div className="grid md:grid-cols-2 gap-4">
              <Select
                label="Role *"
                value={form.role}
                onChange={(e) => update("role", e.target.value)}
                options={[
                  { value: "SUPER_ADMIN", label: "Super Admin" },
                  { value: "ADMIN", label: "Admin" },
                  { value: "RESTAURANT_OWNER", label: "Restaurant Owner" },
                  { value: "RESTAURANT_MANAGER", label: "Restaurant Manager" },
                  { value: "KITCHEN_STAFF", label: "Kitchen Staff" },
                  { value: "DELIVERY_PARTNER", label: "Delivery Partner" },
                ]}
              />
              {(form.role === "ADMIN" || 
                form.role === "KITCHEN_STAFF" || 
                form.role === "RESTAURANT_OWNER" || 
                form.role === "RESTAURANT_MANAGER") && (
                <Select
                  label="Assign to Restaurant"
                  value={form.restaurantId}
                  onChange={(e) => update("restaurantId", e.target.value)}
                  options={[
                    { value: "", label: "Select restaurant..." },
                    ...restaurants.map((r) => ({ value: r.id, label: r.name })),
                  ]}
                />
              )}
            </div>
          </section>

          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base">Send Invite</h2>
                <p className="text-xs text-text-secondary mt-0.5">Send login credentials via email/SMS</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={sendInvite}
                onClick={() => setSendInvite(!sendInvite)}
                className={`relative w-11 h-6 rounded-full transition-colors ${sendInvite ? "bg-primary" : "bg-border-light"}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${sendInvite ? "translate-x-5" : ""}`} />
              </button>
            </div>
          </section>

          <div className="flex justify-end gap-3">
            <Button variant="outline" type="button" onClick={() => router.push("/admin/users")}>Cancel</Button>
            <Button type="submit" isLoading={isSaving} icon={<Save size={16} />}>Create User</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
