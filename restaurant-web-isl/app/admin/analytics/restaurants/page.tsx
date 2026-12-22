"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Select } from "@/components/ui";
import { api } from "@/lib/api/client";
import { useTenant } from "@/lib/whitelabel";
import { Download, Star } from "lucide-react";

interface Restaurant {
  id: string;
  name: string;
  revenue: number;
  orders: number;
  avgOrderValue: number;
  rating: number;
}

export default function RestaurantComparisonPage() {
  const tenant = useTenant();
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [period, setPeriod] = useState("30d");

  useEffect(() => { loadData(); }, [period]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<{ data: any[] }>(`/admin/analytics/top-restaurants?limit=10`);
      const data = res.data || [];
      setRestaurants(data.map((r) => ({
        id: r.id,
        name: r.name,
        revenue: r.revenue || 0,
        orders: r.orderCount || r.orders || 0,
        avgOrderValue: r.avgOrderValue || Math.round((r.revenue || 0) / Math.max(r.orderCount || r.orders || 1, 1)),
        rating: r.rating || 0,
      })));
    } catch {
      setRestaurants([]);
    } finally {
      setIsLoading(false);
    }
  };

  const cs = tenant.locale.currencySymbol;
  const sorted = [...restaurants].sort((a, b) => b.revenue - a.revenue);
  const maxRevenue = sorted[0]?.revenue || 1;

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Restaurant Comparison" />
      <div className="p-6">
        <PageHeader
          title="Restaurant Comparison"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Analytics", href: "/admin/analytics" }, { label: "Comparison" }]}
          actions={
            <div className="flex gap-3">
              <Select value={period} onChange={(e) => setPeriod(e.target.value)} options={[
                { value: "7d", label: "7 Days" }, { value: "30d", label: "30 Days" },
                { value: "90d", label: "90 Days" }, { value: "365d", label: "1 Year" },
              ]} />
              <Button variant="outline" size="sm" icon={<Download size={16} />}>Export</Button>
            </div>
          }
        />

        {isLoading ? (
          <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-20 rounded-xl bg-border-light/40 animate-pulse" />)}</div>
        ) : sorted.length === 0 ? (
          <div className="bg-surface-light rounded-xl border border-border-light p-12 text-center text-text-secondary">
            <p className="font-medium">No restaurant data yet</p>
            <p className="text-xs mt-1">Data will appear once orders are placed</p>
          </div>
        ) : (
          <>
            <div className="bg-surface-light rounded-xl border border-border-light p-6 mb-6">
              <h2 className="font-bold text-base mb-4">Revenue Ranking</h2>
              <div className="space-y-3">
                {sorted.map((r, i) => (
                  <div key={r.id} className="flex items-center gap-4">
                    <span className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${i === 0 ? "bg-yellow-100 text-yellow-700" : i === 1 ? "bg-gray-100 text-gray-700" : i === 2 ? "bg-orange-100 text-orange-700" : "bg-bg-light text-text-secondary"}`}>{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-medium">{r.name}</p>
                        <span className="text-sm font-bold">{cs}{r.revenue.toLocaleString()}</span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-bg-light overflow-hidden">
                        <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(r.revenue / maxRevenue) * 100}%` }} />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-surface-light rounded-xl border border-border-light overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-bg-light">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium text-text-secondary">Restaurant</th>
                    <th className="text-right px-4 py-3 font-medium text-text-secondary">Revenue</th>
                    <th className="text-right px-4 py-3 font-medium text-text-secondary">Orders</th>
                    <th className="text-right px-4 py-3 font-medium text-text-secondary">Avg Order</th>
                    <th className="text-center px-4 py-3 font-medium text-text-secondary">Rating</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-light">
                  {sorted.map((r) => (
                    <tr key={r.id} className="hover:bg-bg-light/50">
                      <td className="px-4 py-3 font-medium">{r.name}</td>
                      <td className="px-4 py-3 text-right">{cs}{r.revenue.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right">{r.orders}</td>
                      <td className="px-4 py-3 text-right">{cs}{r.avgOrderValue}</td>
                      <td className="px-4 py-3 text-center">
                        <span className="inline-flex items-center gap-1">
                          <Star size={12} className="fill-yellow-400 text-yellow-400" />
                          {r.rating > 0 ? r.rating.toFixed(1) : "—"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
