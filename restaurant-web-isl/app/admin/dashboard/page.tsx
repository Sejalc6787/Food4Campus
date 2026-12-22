"use client";

import { useEffect } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { StatCard } from "@/components/ui";
import { useAdminStore } from "@/lib/stores/admin-store";
import { useTenant } from "@/lib/whitelabel";
import {
  Store, ShoppingBag, Users, TrendingUp, ArrowRight,
  AlertCircle, CheckCircle2, Clock,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function AdminDashboardPage() {
  const tenant = useTenant();
  const { dashboard, recentActivity, isLoading, fetchDashboard, fetchActivity } = useAdminStore();

  useEffect(() => {
    fetchDashboard();
    fetchActivity();
  }, [fetchActivity, fetchDashboard]);

  const cs = tenant.locale.currencySymbol;

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Super Admin" subtitle="Platform overview" />
      <div className="p-6">
        <PageHeader title="Dashboard" breadcrumbs={[{ label: "Admin" }]} />

        {isLoading && !dashboard ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-xl bg-border-light/40 animate-pulse" />
            ))}
          </div>
        ) : dashboard ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              <StatCard title="Total Restaurants" value={dashboard.totalRestaurants ?? dashboard.activeRestaurants} icon={<Store size={20} />} trend={dashboard.restaurantGrowth ? { value: dashboard.restaurantGrowth, isPositive: dashboard.restaurantGrowth > 0 } : undefined} />
              <StatCard title="Total Orders" value={dashboard.totalOrders} icon={<ShoppingBag size={20} />} />
              <StatCard title="Total Users" value={dashboard.totalUsers ?? dashboard.totalCustomers} icon={<Users size={20} />} />
              <StatCard title="Platform Revenue" value={`${cs}${dashboard.totalRevenue.toLocaleString()}`} icon={<TrendingUp size={20} />} />
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
              {/* Quick actions */}
              <section className="bg-surface-light rounded-xl border border-border-light p-5">
                <h3 className="font-semibold text-sm mb-4">Quick Actions</h3>
                <div className="space-y-2">
                  <a href="/admin/restaurants" className="flex items-center justify-between p-3 rounded-lg hover:bg-bg-light transition-colors">
                    <div className="flex items-center gap-3">
                      <Store size={18} className="text-primary" />
                      <span className="text-sm font-medium">Manage Restaurants</span>
                    </div>
                    <ArrowRight size={14} className="text-text-secondary" />
                  </a>
                  <a href="/admin/customers" className="flex items-center justify-between p-3 rounded-lg hover:bg-bg-light transition-colors">
                    <div className="flex items-center gap-3">
                      <Users size={18} className="text-primary" />
                      <span className="text-sm font-medium">Manage Customers</span>
                    </div>
                    <ArrowRight size={14} className="text-text-secondary" />
                  </a>
                  <a href="/admin/coupons" className="flex items-center justify-between p-3 rounded-lg hover:bg-bg-light transition-colors">
                    <div className="flex items-center gap-3">
                      <ShoppingBag size={18} className="text-primary" />
                      <span className="text-sm font-medium">Coupons & Promos</span>
                    </div>
                    <ArrowRight size={14} className="text-text-secondary" />
                  </a>
                  <a href="/admin/system" className="flex items-center justify-between p-3 rounded-lg hover:bg-bg-light transition-colors">
                    <div className="flex items-center gap-3">
                      <CheckCircle2 size={18} className="text-primary" />
                      <span className="text-sm font-medium">System Status</span>
                    </div>
                    <ArrowRight size={14} className="text-text-secondary" />
                  </a>
                </div>
              </section>

              {/* Recent activity */}
              <section className="bg-surface-light rounded-xl border border-border-light p-5 lg:col-span-2">
                <h3 className="font-semibold text-sm mb-4">Recent Activity</h3>
                <div className="space-y-3">
                  {recentActivity.length === 0 ? (
                    <p className="text-sm text-text-secondary">No recent activity</p>
                  ) : (
                    recentActivity.slice(0, 8).map((activity, i) => (
                      <div key={i} className="flex items-start gap-3 p-2">
                        <div className={`mt-0.5 p-1 rounded-full ${
                          activity.type === "error" ? "bg-danger/10 text-danger"
                          : activity.type === "success" ? "bg-green-100 text-green-600"
                          : "bg-blue-100 text-blue-600"
                        }`}>
                          {activity.type === "error" ? <AlertCircle size={14} />
                          : activity.type === "success" ? <CheckCircle2 size={14} />
                          : <Clock size={14} />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm">{activity.message || activity.details}</p>
                          <p className="text-xs text-text-secondary">{formatDistanceToNow(new Date(activity.createdAt || activity.timestamp), { addSuffix: true })}</p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </section>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
