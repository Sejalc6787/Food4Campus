"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { StatCard, Button, Select } from "@/components/ui";
import { useTenant } from "@/lib/whitelabel";
import { api } from "@/lib/api/client";
import { Download, TrendingUp, ShoppingBag, Users, Star, Calendar } from "lucide-react";

interface ReportData {
  totalOrders: number;
  totalRevenue: number;
  totalCustomers: number;
  avgOrderValue: number;
  avgRating: number;
  ordersByDay: Array<{ date: string; orders: number; revenue: number }>;
  topItems: Array<{ name: string; quantity: number; revenue: number }>;
  ordersByStatus: Record<string, number>;
}

export default function ReportsPage() {
  const tenant = useTenant();
  const [data, setData] = useState<ReportData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [period, setPeriod] = useState("7d");

  useEffect(() => {
    loadReport();
  }, [period]);

  const loadReport = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<{ data: ReportData }>(`/admin/reports?period=${period}`);
      setData(res.data);
    } catch {
      setData({
        totalOrders: 0,
        totalRevenue: 0,
        totalCustomers: 0,
        avgOrderValue: 0,
        avgRating: 0,
        ordersByDay: [],
        topItems: [],
        ordersByStatus: {},
      });
    } finally {
      setIsLoading(false);
    }
  };

  const cs = tenant.locale.currencySymbol;

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Reports" />
      <div className="p-4 sm:p-6">
        <PageHeader
          title="Analytics & Reports"
          breadcrumbs={[{ label: "Dashboard", href: "/dashboard" }, { label: "Reports" }]}
          actions={
            <Button variant="outline" size="sm" icon={<Download size={16} />}>
              Export CSV
            </Button>
          }
        />

        {/* Period selector */}
        <div className="flex items-center gap-3 mb-6">
          <Calendar size={16} className="text-text-secondary shrink-0" />
          <div className="w-full sm:w-52">
            <Select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              options={[
                { value: "1d", label: "Today" },
                { value: "7d", label: "Last 7 Days" },
                { value: "30d", label: "Last 30 Days" },
                { value: "90d", label: "Last 90 Days" },
              ]}
            />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 mb-6 sm:mb-8">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className={`h-24 sm:h-28 rounded-xl bg-border-light/40 animate-pulse ${i === 4 ? "col-span-2 lg:col-span-1" : ""}`} />
            ))}
          </div>
        ) : data ? (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 mb-6 sm:mb-8">
              <StatCard title="Total Orders" value={data.totalOrders} icon={<ShoppingBag size={20} />} />
              <StatCard title="Total Revenue" value={`${cs}${data.totalRevenue.toLocaleString()}`} icon={<TrendingUp size={20} />} />
              <StatCard title="Customers" value={data.totalCustomers} icon={<Users size={20} />} />
              <StatCard title="Avg Order Value" value={`${cs}${data.avgOrderValue.toFixed(0)}`} icon={<TrendingUp size={20} />} />
              <StatCard title="Avg Rating" value={data.avgRating.toFixed(1)} icon={<Star size={20} />} className="col-span-2 lg:col-span-1" />
            </div>

            <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
              {/* Orders by day - simple bar chart table */}
              <section className="min-w-0 bg-surface-light rounded-xl border border-border-light p-4 sm:p-6">
                <h3 className="font-semibold text-sm mb-4">Orders by Day</h3>
                {data.ordersByDay.length === 0 ? (
                  <p className="text-sm text-text-secondary">No data available</p>
                ) : (
                  <div className="space-y-2">
                    {data.ordersByDay.slice(-7).map((day) => {
                      const maxOrders = Math.max(...data.ordersByDay.map((d) => d.orders), 1);
                      const pct = (day.orders / maxOrders) * 100;
                      return (
                        <div key={day.date} className="flex items-center gap-2 sm:gap-3">
                          <span className="text-xs text-text-secondary w-14 sm:w-16 shrink-0">
                            {new Date(day.date).toLocaleDateString("en", { weekday: "short", day: "numeric" })}
                          </span>
                          <div className="flex-1 min-w-0 h-6 bg-border-light/30 rounded overflow-hidden">
                            <div className="h-full bg-primary/80 rounded flex items-center px-2" style={{ width: `${Math.max(pct, 5)}%` }}>
                              <span className="text-[10px] font-bold text-white">{day.orders}</span>
                            </div>
                          </div>
                          <span className="text-xs font-medium w-16 sm:w-20 text-right shrink-0">{cs}{day.revenue.toLocaleString()}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Top items */}
              <section className="min-w-0 bg-surface-light rounded-xl border border-border-light p-4 sm:p-6">
                <h3 className="font-semibold text-sm mb-4">Top Selling Items</h3>
                {data.topItems.length === 0 ? (
                  <p className="text-sm text-text-secondary">No data available</p>
                ) : (
                  <div className="space-y-3">
                    {data.topItems.slice(0, 10).map((item, i) => (
                      <div key={i} className="flex items-center gap-2 sm:gap-3">
                        <span className="text-xs font-bold text-text-secondary w-5 text-right shrink-0">#{i + 1}</span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{item.name}</p>
                        </div>
                        <span className="text-xs text-text-secondary shrink-0">{item.quantity} sold</span>
                        <span className="text-sm font-semibold shrink-0">{cs}{item.revenue.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Order status breakdown */}
              <section className="min-w-0 bg-surface-light rounded-xl border border-border-light p-4 sm:p-6 lg:col-span-2">
                <h3 className="font-semibold text-sm mb-4">Order Status Breakdown</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                  {Object.entries(data.ordersByStatus).map(([status, count]) => (
                    <div key={status} className="text-center p-3 rounded-lg bg-bg-light">
                      <p className="text-xl sm:text-2xl font-bold">{count}</p>
                      <p className="text-xs text-text-secondary capitalize">{status.toLowerCase().replace("_", " ")}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
