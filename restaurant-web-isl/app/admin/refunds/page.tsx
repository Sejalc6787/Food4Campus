"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Badge, Button } from "@/components/ui";
import { api } from "@/lib/api/client";
import { useTenant } from "@/lib/whitelabel";
import { toast } from "sonner";

interface RefundOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  restaurantName: string;
  total: number;
  status: string;
  paymentStatus: string;
  cancellationReason: string | null;
  updatedAt: string;
}

export default function AdminRefundsPage() {
  const tenant = useTenant();
  const [orders, setOrders] = useState<RefundOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [reason, setReason] = useState<Record<string, string>>({});
  const cs = tenant.locale.currencySymbol;

  const loadRefunds = async () => {
    setLoading(true);
    try {
      const res = await api.get<any>("/admin/refunds");
      setOrders(res.data?.refunds || []);
    } catch {
      toast.error("Failed to load refunds");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRefunds();
  }, []);

  const act = async (id: string, action: "refund" | "reject" | "cancel") => {
    try {
      await api.patch(`/admin/refunds/${id}`, { action, reason: reason[id] });
      toast.success("Refund order updated");
      await loadRefunds();
    } catch {
      toast.error("Failed to update refund");
    }
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Refunds" />
      <div className="p-6">
        <PageHeader
          title="Refund Requests"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Refunds" }]}
          actions={<Button variant="outline" size="sm" onClick={loadRefunds}>Refresh</Button>}
        />

        <div className="overflow-hidden rounded-xl border border-border-light bg-surface-light">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg-light text-xs uppercase text-text-secondary">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Customer / Restaurant</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-light">
              {loading ? (
                <tr><td className="px-4 py-8 text-center text-text-secondary" colSpan={6}>Loading refunds...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td className="px-4 py-8 text-center text-text-secondary" colSpan={6}>No refund or cancellation orders found</td></tr>
              ) : orders.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-3">
                    <p className="font-bold">#{order.orderNumber}</p>
                    <p className="text-xs text-text-secondary">{new Date(order.updatedAt).toLocaleString()}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p>{order.customerName}</p>
                    <p className="text-xs text-text-secondary">{order.restaurantName}</p>
                  </td>
                  <td className="px-4 py-3 font-semibold">{cs}{order.total}</td>
                  <td className="px-4 py-3">
                    <div className="space-y-1">
                      <Badge variant={order.status === "REFUNDED" ? "success" : order.status === "CANCELLED" ? "danger" : "warning"}>{order.status}</Badge>
                      <p className="text-xs text-text-secondary">{order.paymentStatus}</p>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <input
                      className="w-full rounded-lg border border-border-light px-3 py-2 text-xs outline-none focus:border-primary"
                      placeholder={order.cancellationReason || "Admin note / refund reason"}
                      value={reason[order.id] || ""}
                      onChange={(e) => setReason({ ...reason, [order.id]: e.target.value })}
                    />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" onClick={() => act(order.id, "refund")}>Refund</Button>
                      <Button size="sm" variant="outline" onClick={() => act(order.id, "reject")}>Reject</Button>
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
