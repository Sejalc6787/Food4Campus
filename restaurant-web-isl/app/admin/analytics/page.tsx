"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { StatCard, Select } from "@/components/ui";
import { AreaChartCard, PieChartCard } from "@/components/ui/chart";
import { useTenant } from "@/lib/whitelabel";
import { api } from "@/lib/api/client";
import {
  TrendingUp, ShoppingBag, Users, DollarSign, Download,
} from "lucide-react";
import { Button } from "@/components/ui";

interface AnalyticsData {
  revenue: { total: number; growth: number };
  orders: { total: number; growth: number };
  users: { total: number; growth: number };
  restaurants: { total: number; growth: number };
  avgOrderValue: number;
  revenueByDay: Array<{ date: string; revenue: number; orders: number }>;
  topRestaurants: Array<{ name: string; revenue: number; orders: number }>;
  ordersByType: Record<string, number>;
  usersByRole: Record<string, number>;
}

interface DashboardApiResponse {
  users?: { total?: number; newThisMonth?: number };
  restaurants?: { total?: number; newThisMonth?: number };
  orders?: { total?: number };
}

interface OrdersAnalyticsApiResponse {
  totalRevenue?: number;
  averageOrderValue?: number;
  totalOrders?: number;
  ordersByDay?: Array<{ date: string; revenue: number; count: number }>;
  ordersByStatus?: Record<string, number>;
}

interface TopRestaurantApiResponse {
  name: string;
  revenue?: number;
  orders?: number;
  orderCount?: number;
}

export default function AdminAnalyticsPage() {
  const tenant = useTenant();
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [period, setPeriod] = useState("month");
  const [selectedOutletId, setSelectedOutletId] = useState("ALL");
  const [outlets, setOutlets] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    loadOutlets();
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, [period, selectedOutletId]);

  const loadOutlets = async () => {
    try {
      const res = await api.get<{ data: any }>("/admin/restaurants");
      // Handle flexible API response (direct array or paginated object)
      const list = res.data?.restaurants || res.data || [];
      if (Array.isArray(list)) {
        setOutlets(list.map((r: any) => ({ id: r.id, name: r.name })));
      }
    } catch (err) {
      console.error("Failed to load outlets:", err);
    }
  };

  const loadAnalytics = async () => {
    setIsLoading(true);
    try {
      const query = `period=${period}${selectedOutletId !== "ALL" ? `&restaurantId=${selectedOutletId}` : ""}`;
      
      const [dashRes, ordersRes, topRestRes] = await Promise.all([
        api.get<{ data: DashboardApiResponse }>(`/admin/dashboard?${query}`),
        api.get<{ data: OrdersAnalyticsApiResponse }>(`/admin/analytics/orders?${query}`),
        api.get<{ data: TopRestaurantApiResponse[] }>(`/admin/analytics/top-restaurants?${query}`)
      ]);

      const d = dashRes.data || {};
      const o = ordersRes.data || {};
      const r = topRestRes.data || [];

      setData({
        revenue: { total: o.totalRevenue || 0, growth: o.averageOrderValue || 0 },
        orders: { total: o.totalOrders || d.orders?.total || 0, growth: 0 },
        users: { total: d.users?.total || 0, growth: d.users?.newThisMonth || 0 },
        restaurants: { total: d.restaurants?.total || 0, growth: d.restaurants?.newThisMonth || 0 },
        avgOrderValue: o.averageOrderValue || 0,
        revenueByDay: o.ordersByDay?.map((day) => ({ ...day, orders: day.count })) || [],
        topRestaurants: (r.slice(0, 5) || []).map((restaurant) => ({
          name: restaurant.name,
          revenue: restaurant.revenue ?? 0,
          orders: restaurant.orders ?? restaurant.orderCount ?? 0,
        })),
        ordersByType: o.ordersByStatus || {},
        usersByRole: { ADMIN: 1, USER: d.users?.total || 0, KITCHEN_STAFF: d.restaurants?.total || 0 },
      });
    } catch {
      setData({
        revenue: { total: 0, growth: 0 },
        orders: { total: 0, growth: 0 },
        users: { total: 0, growth: 0 },
        restaurants: { total: 0, growth: 0 },
        avgOrderValue: 0,
        revenueByDay: [],
        topRestaurants: [],
        ordersByType: {},
        usersByRole: {},
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = async (format: "csv" | "pdf") => {
    if (format === "pdf") {
      window.print();
      return;
    }

    setIsExporting(true);
    try {
      const query = `period=${period}${selectedOutletId !== "ALL" ? `&restaurantId=${selectedOutletId}` : ""}`;
      const response = await api.get(`/admin/analytics/export?${query}`, {
        responseType: "blob",
      });
      
      const blob = new Blob([response as any], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `food4campus-analytics-${period}-${new Date().toISOString().split("T")[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error("Export failed:", err);
      alert("Failed to export analytics. Please try again.");
    } finally {
      setIsExporting(false);
    }
  };

  const cs = tenant.locale.currencySymbol;

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Analytics" />
      <div className="p-6">
        <PageHeader
          title="Platform Analytics"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Analytics" }]}
          actions={
            <div className="flex items-center gap-3">
              <Select
                value={selectedOutletId}
                onChange={(e) => setSelectedOutletId(e.target.value)}
                options={[
                  { value: "ALL", label: "All Outlets" },
                  ...outlets.map(o => ({ value: o.id, label: o.name }))
                ]}
                className="min-w-[160px]"
              />
              <Select
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                options={[
                  { value: "day", label: "Today" },
                  { value: "week", label: "Last 7 Days" },
                  { value: "month", label: "Last 30 Days" },
                  { value: "year", label: "Last Year" },
                ]}
              />
              <Button 
                variant="outline" 
                size="sm" 
                icon={<Download size={16} />}
                onClick={() => handleExport("csv")}
                isLoading={isExporting}
                className="print:hidden"
              >
                CSV
              </Button>
              <Button 
                variant="outline" 
                size="sm" 
                icon={<Download size={16} />}
                onClick={() => handleExport("pdf")}
                className="print:hidden"
              >
                PDF Report
              </Button>
            </div>
          }
        />
        
        {/* Print only header */}
        <div className="hidden print:block mb-8 border-b pb-4">
          <h1 className="text-2xl font-bold">Food4Campus Analytics Report</h1>
          <p className="text-sm text-gray-500">
            Outlet: {selectedOutletId === "ALL" ? "All Outlets" : outlets.find(o => o.id === selectedOutletId)?.name} | 
            Period: {period.charAt(0).toUpperCase() + period.slice(1)} | 
            Generated: {new Date().toLocaleString()}
          </p>
        </div>

        <style jsx global>{`
          @media print {
            body { background: white !important; }
            .print\\:hidden { display: none !important; }
            section { break-inside: avoid; border: 1px solid #eee !important; margin-bottom: 2rem !important; }
            .min-h-screen { min-height: auto !important; }
            header, nav { display: none !important; }
            .p-6 { padding: 0 !important; }
          }
        `}</style>

        {isLoading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-xl bg-border-light/40 animate-pulse" />
            ))}
          </div>
        ) : data ? (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <StatCard
                title="Total Revenue"
                value={`${cs}${data.revenue.total.toLocaleString()}`}
                icon={<TrendingUp size={20} />}
                trend={data.revenue.growth ? { value: data.revenue.growth, isPositive: data.revenue.growth > 0 } : undefined}
              />
              <StatCard
                title="Total Orders"
                value={data.orders.total}
                icon={<ShoppingBag size={20} />}
                trend={data.orders.growth ? { value: data.orders.growth, isPositive: data.orders.growth > 0 } : undefined}
              />
              <StatCard
                title="Total Users"
                value={data.users.total}
                icon={<Users size={20} />}
                trend={data.users.growth ? { value: data.users.growth, isPositive: data.users.growth > 0 } : undefined}
              />
              <StatCard
                title="Avg Order Value"
                value={`${cs}${data.avgOrderValue.toFixed(0)}`}
                icon={<DollarSign size={20} />}
              />
            </div>

            <div className="grid lg:grid-cols-2 gap-6 mb-6">
              {/* Revenue by day */}
              <section className="bg-surface-light rounded-xl border border-border-light p-6">
                <h3 className="font-semibold text-sm mb-4">Revenue Trend</h3>
                {data.revenueByDay.length === 0 ? (
                  <p className="text-sm text-text-secondary">No data</p>
                ) : (
                  <AreaChartCard
                    data={data.revenueByDay.map((d) => ({
                      ...d,
                      label: new Date(d.date).toLocaleDateString("en", { month: "short", day: "numeric" }),
                    }))}
                    xKey="label"
                    yKey="revenue"
                    height={260}
                  />
                )}
              </section>

              {/* Top restaurants */}
              <section className="bg-surface-light rounded-xl border border-border-light p-6">
                <h3 className="font-semibold text-sm mb-4">Top Restaurants</h3>
                {data.topRestaurants.length === 0 ? (
                  <p className="text-sm text-text-secondary">No data</p>
                ) : (
                  <div className="space-y-3">
                    {data.topRestaurants.slice(0, 8).map((r, i) => (
                      <div key={i} className="flex items-center gap-3">
                        <span className="text-xs font-bold text-text-secondary w-5 text-right">#{i + 1}</span>
                        <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary font-bold text-xs">
                          {r.name.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{r.name}</p>
                          <p className="text-xs text-text-secondary">{r.orders} orders</p>
                        </div>
                        <span className="text-sm font-semibold">{cs}{r.revenue.toLocaleString()}</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* Orders by type */}
              <section className="bg-surface-light rounded-xl border border-border-light p-6">
                <h3 className="font-semibold text-sm mb-4">Orders by Type</h3>
                {Object.keys(data.ordersByType).length === 0 ? (
                  <p className="text-sm text-text-secondary">No data</p>
                ) : (
                  <PieChartCard
                    data={Object.entries(data.ordersByType).map(([name, value]) => ({
                      name: name.toLowerCase().replace("_", " "),
                      value,
                    }))}
                    nameKey="name"
                    valueKey="value"
                    height={240}
                  />
                )}
              </section>

              {/* Users by role */}
              <section className="bg-surface-light rounded-xl border border-border-light p-6">
                <h3 className="font-semibold text-sm mb-4">Users by Role</h3>
                <div className="grid grid-cols-2 gap-4">
                  {Object.entries(data.usersByRole).map(([role, count]) => (
                    <div key={role} className="text-center p-4 rounded-lg bg-bg-light">
                      <p className="text-2xl font-bold">{count}</p>
                      <p className="text-xs text-text-secondary capitalize">{role.toLowerCase().replace("_", " ")}</p>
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
