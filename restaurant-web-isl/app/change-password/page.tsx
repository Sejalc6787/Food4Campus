"use client";

import { useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Input } from "@/components/ui";
import { api } from "@/lib/api/client";
import { toast } from "sonner";
import { Save, Lock, Eye, EyeOff } from "lucide-react";

export default function ChangePasswordPage() {
  const [form, setForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.currentPassword || !form.newPassword) {
      toast.error("All fields are required");
      return;
    }
    if (form.newPassword.length < 8) {
      toast.error("Password must be at least 8 characters");
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    setIsSubmitting(true);
    try {
      await api.post("/auth/change-password", {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      toast.success("Password changed successfully");
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch {
      toast.error("Failed to change password. Check your current password.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Change Password" />
      <div className="p-6 max-w-md mx-auto">
        <PageHeader
          title="Change Password"
          breadcrumbs={[{ label: "Settings" }, { label: "Change Password" }]}
        />

        <form onSubmit={handleSubmit} className="bg-surface-light rounded-xl border border-border-light p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Lock size={18} className="text-primary" />
            </div>
            <div>
              <h2 className="font-bold text-base">Update Password</h2>
              <p className="text-xs text-text-secondary">Ensure your account stays secure</p>
            </div>
          </div>

          <div className="space-y-4">
            <div className="relative">
              <Input
                label="Current Password *"
                type={showCurrent ? "text" : "password"}
                value={form.currentPassword}
                onChange={(e) => setForm({ ...form, currentPassword: e.target.value })}
                placeholder="Enter current password"
              />
              <button
                type="button"
                className="absolute right-3 top-[34px] text-text-secondary hover:text-text-primary"
                onClick={() => setShowCurrent(!showCurrent)}
              >
                {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <div className="relative">
              <Input
                label="New Password *"
                type={showNew ? "text" : "password"}
                value={form.newPassword}
                onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                placeholder="At least 8 characters"
              />
              <button
                type="button"
                className="absolute right-3 top-[34px] text-text-secondary hover:text-text-primary"
                onClick={() => setShowNew(!showNew)}
              >
                {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>

            <Input
              label="Confirm New Password *"
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              placeholder="Repeat new password"
              error={form.confirmPassword && form.newPassword !== form.confirmPassword ? "Passwords do not match" : undefined}
            />

            {/* Password strength indicators */}
            {form.newPassword && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-text-secondary">Password requirements:</p>
                <div className="space-y-0.5 text-xs">
                  <p className={form.newPassword.length >= 8 ? "text-green-600" : "text-text-secondary"}>
                    {form.newPassword.length >= 8 ? "✓" : "○"} At least 8 characters
                  </p>
                  <p className={/[A-Z]/.test(form.newPassword) ? "text-green-600" : "text-text-secondary"}>
                    {/[A-Z]/.test(form.newPassword) ? "✓" : "○"} One uppercase letter
                  </p>
                  <p className={/[0-9]/.test(form.newPassword) ? "text-green-600" : "text-text-secondary"}>
                    {/[0-9]/.test(form.newPassword) ? "✓" : "○"} One number
                  </p>
                  <p className={/[^A-Za-z0-9]/.test(form.newPassword) ? "text-green-600" : "text-text-secondary"}>
                    {/[^A-Za-z0-9]/.test(form.newPassword) ? "✓" : "○"} One special character
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="mt-6">
            <Button type="submit" isLoading={isSubmitting} icon={<Save size={16} />} className="w-full">
              Change Password
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
