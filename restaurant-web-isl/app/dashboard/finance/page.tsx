"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button } from "@/components/ui";
import { api } from "@/lib/api/client";
import { useTenant } from "@/lib/whitelabel";
import { toast } from "sonner";

interface FinanceOverview {
  deliveredRevenue: number;
  deliveredOrders: number;
  restaurantPayable: number;
  adminCommission: number;
  deliveryPayable: number;
  cashInHand: number;
  cashOrders: number;
  paymentModes: Array<{ mode: string; orders: number; amount: number }>;
  recentTransactions: Array<{
    id: string;
    orderNumber: string;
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

export default function RestaurantFinancePage() {
  const tenant = useTenant();
  const [data, setData] = useState<FinanceOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const cs = tenant.locale.currencySymbol;
  const money = (value: number) => `${cs}${Math.round(value || 0).toLocaleString("en-IN")}`;
  const modeLabel = (mode: string) => mode === "NET_BANKING" ? "Net Banking" : mode.replaceAll("_", " ");

  const loadFinance = async () => {
    setLoading(true);
    try {
      const res = await api.get<{ data: FinanceOverview }>("/admin/finance/overview");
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
      <div className="p-4 sm:p-6">
        <PageHeader
          title="Finance & Payments"
          breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Finance" }]}
          actions={<Button variant="outline" size="sm" onClick={loadFinance}>Refresh</Button>}
        />

        {loading ? (
          <div className="rounded-xl border border-border-light bg-surface-light p-8 text-center text-text-secondary">Loading finance overview...</div>
        ) : !data ? (
          <div className="rounded-xl border border-border-light bg-surface-light p-8 text-center text-text-secondary">No finance data available</div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
              <StatCard title="Delivered Revenue" value={money(data.deliveredRevenue)} hint={`${data.deliveredOrders} delivered orders`} />
              <StatCard title="Restaurant Payable" value={money(data.restaurantPayable)} hint="After platform commission" />
              <StatCard title="Platform Commission" value={money(data.adminCommission)} hint="Deducted from subtotal" />
              <StatCard title="Cash In Hand" value={money(data.cashInHand)} hint={`${data.cashOrders} cash orders`} />
            </div>

            <section className="mt-6 rounded-xl border border-border-light bg-surface-light p-4 sm:p-5">
              <h3 className="mb-4 font-semibold">Payment Mode Breakdown</h3>
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {(data.paymentModes || []).map((mode) => (
                  <div key={mode.mode} className="rounded-lg border border-border-light bg-bg-light p-3 sm:p-4 min-w-0">
                    <p className="text-xs font-semibold uppercase text-text-secondary truncate">{modeLabel(mode.mode)}</p>
                    <p className="mt-2 text-lg sm:text-xl font-bold truncate">{money(mode.amount)}</p>
                    <p className="text-xs text-text-secondary">{mode.orders} orders</p>
                  </div>
                ))}
                {(data.paymentModes || []).length === 0 && (
                  <p className="col-span-full text-sm text-text-secondary">No payment transactions yet</p>
                )}
              </div>
            </section>

            <section className="mt-6 rounded-xl border border-border-light bg-surface-light p-4 sm:p-5">
              <h3 className="mb-4 font-semibold">Recent Transactions</h3>
              {(data.recentTransactions || []).length === 0 ? (
                <p className="text-sm text-text-secondary">No recent transactions</p>
              ) : (
                <>
                  <div className="space-y-3 md:hidden">
                    {(data.recentTransactions || []).map((tx) => (
                      <div key={tx.id} className="rounded-lg border border-border-light bg-bg-light p-3.5 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-sm">#{tx.orderNumber}</p>
                            <p className="text-xs text-text-primary truncate">{tx.customerName}</p>
                            {tx.customerPhone && <p className="text-xs text-text-secondary">{tx.customerPhone}</p>}
                          </div>
                          <span className="font-bold text-sm shrink-0">{money(tx.amount)}</span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary pt-1 border-t border-border-light">
                          <span>{modeLabel(tx.paymentMethod)}</span>
                          <span className="font-medium text-text-primary">{modeLabel(tx.paymentStatus)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead className="text-xs uppercase text-text-secondary">
                        <tr>
                          <th className="py-3">Order</th>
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
                </>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
