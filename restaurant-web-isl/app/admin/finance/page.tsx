"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button } from "@/components/ui";
import { api } from "@/lib/api/client";
import { useTenant } from "@/lib/whitelabel";
import { toast } from "sonner";

interface FinanceOverview {
  paidRevenue: number;
  paidOrders: number;
  deliveredRevenue: number;
  deliveredOrders: number;
  adminCommission: number;
  restaurantPayable: number;
  deliveryPayable: number;
  cashInHand: number;
  cashOrders: number;
  refundAmount: number;
  refundOrders: number;
  activeRestaurants: number;
  activeDeliverymen: number;
  platformCommissionPct: number;
  deliveryCommissionPct: number;
  paymentModes: Array<{ mode: string; orders: number; amount: number }>;
  recentTransactions: Array<{
    id: string;
    orderNumber: string;
    restaurantName: string;
    customerName: string;
    customerPhone: string | null;
    amount: number;
    paymentMethod: string;
    paymentStatus: string;
    createdAt: string;
  }>;
}

function StatCard({ title, value, hint }: { title: string; value: string; hint?: string }) {
  return (
    <section className="rounded-xl border border-border-light bg-surface-light p-5">
      <p className="text-xs font-semibold uppercase text-text-secondary">{title}</p>
      <p className="mt-2 text-2xl font-bold">{value}</p>
      {hint && <p className="mt-1 text-xs text-text-secondary">{hint}</p>}
    </section>
  );
}

export default function AdminFinancePage() {
  const tenant = useTenant();
  const [data, setData] = useState<FinanceOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const cs = tenant.locale.currencySymbol;
  const money = (value: number) => `${cs}${Math.round(value || 0).toLocaleString("en-IN")}`;
  const modeLabel = (mode: string) => mode === "NET_BANKING" ? "Net Banking" : mode.replaceAll("_", " ");

  const loadFinance = async () => {
    setLoading(true);
    try {
      const res = await api.get<any>("/admin/finance/overview");
      setData(res.data);
    } catch {
      toast.error("Failed to load finance overview");
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFinance();
  }, []);

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Finance" />
      <div className="p-6">
        <PageHeader
          title="Finance & Settlements"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Finance" }]}
          actions={<Button variant="outline" size="sm" onClick={loadFinance}>Refresh</Button>}
        />

        {loading ? (
          <div className="rounded-xl border border-border-light bg-surface-light p-8 text-center text-text-secondary">Loading finance overview...</div>
        ) : !data ? (
          <div className="rounded-xl border border-border-light bg-surface-light p-8 text-center text-text-secondary">No finance data available</div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <StatCard title="Paid Revenue" value={money(data.paidRevenue)} hint={`${data.paidOrders} paid orders`} />
              <StatCard title="Delivered Revenue" value={money(data.deliveredRevenue)} hint={`${data.deliveredOrders} delivered orders`} />
              <StatCard title="Admin Commission" value={money(data.adminCommission)} hint={`${data.platformCommissionPct}% platform commission`} />
              <StatCard title="Cash In Hand" value={money(data.cashInHand)} hint={`${data.cashOrders} cash orders`} />
              <StatCard title="Restaurant Payable" value={money(data.restaurantPayable)} hint="Estimated after commission" />
              <StatCard title="Delivery Payable" value={money(data.deliveryPayable)} hint={`${data.deliveryCommissionPct}% delivery commission`} />
              <StatCard title="Refund Exposure" value={money(data.refundAmount)} hint={`${data.refundOrders} refund/cancel orders`} />
              <StatCard title="Active Network" value={`${data.activeRestaurants} / ${data.activeDeliverymen}`} hint="restaurants / deliverymen" />
            </div>

            <section className="mt-6 rounded-xl border border-border-light bg-surface-light p-5">
              <h3 className="mb-4 font-semibold">Payment Mode Breakdown</h3>
              <div className="grid gap-3 md:grid-cols-4">
                {(data.paymentModes || []).map((mode) => (
                  <div key={mode.mode} className="rounded-lg border border-border-light bg-bg-light p-4">
                    <p className="text-xs font-semibold uppercase text-text-secondary">{modeLabel(mode.mode)}</p>
                    <p className="mt-2 text-xl font-bold">{money(mode.amount)}</p>
                    <p className="text-xs text-text-secondary">{mode.orders} orders</p>
                  </div>
                ))}
                {(data.paymentModes || []).length === 0 && (
                  <p className="text-sm text-text-secondary">No payment transactions yet</p>
                )}
              </div>
            </section>

            <section className="mt-6 rounded-xl border border-border-light bg-surface-light p-5">
              <h3 className="mb-4 font-semibold">Recent Transactions</h3>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="text-xs uppercase text-text-secondary">
                    <tr>
                      <th className="py-3">Order</th>
                      <th className="py-3">Restaurant</th>
                      <th className="py-3">Customer</th>
                      <th className="py-3">Mode</th>
                      <th className="py-3">Status</th>
                      <th className="py-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-light">
                    {(data.recentTransactions || []).map((tx) => (
                      <tr key={tx.id}>
                        <td className="py-3 font-semibold">{tx.orderNumber}</td>
                        <td className="py-3">{tx.restaurantName}</td>
                        <td className="py-3">
                          <div>{tx.customerName}</div>
                          {tx.customerPhone && <div className="text-xs text-text-secondary">{tx.customerPhone}</div>}
                        </td>
                        <td className="py-3">{modeLabel(tx.paymentMethod)}</td>
                        <td className="py-3">{modeLabel(tx.paymentStatus)}</td>
                        <td className="py-3 text-right font-semibold">{money(tx.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="mt-6 rounded-xl border border-border-light bg-surface-light p-5">
              <div className="mb-4 flex items-center gap-2">
                <h3 className="font-semibold">Settlement Notes</h3>
              </div>
              <div className="grid gap-3 text-sm text-text-secondary md:grid-cols-3">
                <p>Restaurant payable is estimated from delivered subtotal minus platform commission.</p>
                <p>Delivery payable is estimated from collected delivery fee and delivery commission settings.</p>
                <p>Dedicated withdrawal transaction tables can be added next for approval-based payouts.</p>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
