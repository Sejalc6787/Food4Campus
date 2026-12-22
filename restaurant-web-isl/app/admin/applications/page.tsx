"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button } from "@/components/ui";
import { api } from "@/lib/api/client";
import { toast } from "sonner";

interface Application {
  id: string;
  type: string;
  status: string;
  applicantName: string;
  phone: string;
  email?: string | null;
  businessName?: string | null;
  city?: string | null;
  createdAt: string;
}

export default function AdminApplicationsPage() {
  const [type, setType] = useState<"restaurants" | "deliverymen">("restaurants");
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<any>(`/admin/applications/${type}`);
      setApplications(res.data?.applications || []);
    } catch {
      toast.error("Failed to load applications");
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [type]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      api.get<any>(`/admin/applications/${type}`)
        .then((res) => setApplications(res.data?.applications || []))
        .catch(() => undefined);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [type]);

  const review = async (id: string, status: "APPROVED" | "REJECTED") => {
    try {
      await api.patch(`/admin/applications/${id}/review`, { status });
      toast.success(`Application ${status.toLowerCase()}`);
      await load();
    } catch (error: any) {
      toast.error(error?.message || "Failed to review application");
    }
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Partner Applications" />
      <div className="p-6">
        <PageHeader title="Partner Applications" breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Applications" }]} />
        <div className="mb-5 flex gap-2">
          <button className={`rounded-lg px-3 py-2 text-sm font-semibold ${type === "restaurants" ? "bg-primary text-white" : "border border-border-light bg-surface-light"}`} onClick={() => setType("restaurants")}>Restaurants</button>
          <button className={`rounded-lg px-3 py-2 text-sm font-semibold ${type === "deliverymen" ? "bg-primary text-white" : "border border-border-light bg-surface-light"}`} onClick={() => setType("deliverymen")}>Deliverymen</button>
        </div>
        <div className="overflow-hidden rounded-xl border border-border-light bg-surface-light">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg-light text-xs uppercase text-text-secondary">
              <tr>
                <th className="px-4 py-3">Applicant</th>
                <th className="px-4 py-3">Business / City</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-light">
              {loading ? (
                <tr><td className="px-4 py-8 text-center text-text-secondary" colSpan={5}>Loading...</td></tr>
              ) : applications.length === 0 ? (
                <tr><td className="px-4 py-8 text-center text-text-secondary" colSpan={5}>No applications found</td></tr>
              ) : applications.map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3">
                    <p className="font-semibold">{item.applicantName}</p>
                    <p className="text-xs text-text-secondary">{item.phone}{item.email ? ` · ${item.email}` : ""}</p>
                  </td>
                  <td className="px-4 py-3">{item.businessName || "-"}<p className="text-xs text-text-secondary">{item.city || "-"}</p></td>
                  <td className="px-4 py-3">{item.status}</td>
                  <td className="px-4 py-3 text-xs text-text-secondary">{new Date(item.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" onClick={() => review(item.id, "APPROVED")} disabled={item.status === "APPROVED"}>Approve</Button>
                      <Button size="sm" variant="outline" onClick={() => review(item.id, "REJECTED")} disabled={item.status === "REJECTED"}>Reject</Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
