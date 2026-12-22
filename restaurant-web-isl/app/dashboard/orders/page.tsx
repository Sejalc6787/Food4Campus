"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Select } from "@/components/ui";
import { DataTable } from "@/components/ui/data-table";
import { useTenant } from "@/lib/whitelabel";
import { api } from "@/lib/api/client";
import {
  hasOrderBeenAlerted,
  markOrderAlerted,
  notifyNewOrderAlert,
  notifyOrderEvent,
  shouldHandleOrderEventForUser,
} from "@/lib/realtime/order-alerts";
import { subscribeToOrderEvents } from "@/lib/realtime/order-socket";
import { useAuthStore } from "@/lib/stores/auth-store";
import { Search, Download, Eye } from "lucide-react";
import { format } from "date-fns";

interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  deliveryPartnerName?: string | null;
  deliveryPartnerPhone?: string | null;
  items: Array<{ name: string; quantity: number }>;
  totalAmount: number;
  status: string;
  orderType: string;
  paymentMethod: string;
  createdAt: string;
}

export default function ManagerOrdersPage() {
  const tenant = useTenant();
  const user = useAuthStore((state) => state.user);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const hasInitializedOrders = useRef(false);
  const seenPendingIds = useRef<Set<string>>(new Set());

  const loadOrders = useCallback(
    async (showLoading = true) => {
      if (showLoading) setIsLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "20" });
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        if (search) params.set("search", search);
        const res = await api.get<{
          data?: { orders?: Order[]; total?: number };
        }>(`/admin/orders?${params}`);
        const resData = res as Record<string, unknown>;
        const nested = resData.data as
          { orders?: Order[]; total?: number } | undefined;
        const nextOrders = nested?.orders || [];
        const isUnfilteredPendingView =
          !search && page === 1 && (statusFilter === "ALL" || statusFilter === "PENDING");
        if (isUnfilteredPendingView) {
          const pendingOrders = nextOrders.filter((order) => order.status === "PENDING");
          if (!hasInitializedOrders.current) {
            hasInitializedOrders.current = true;
            pendingOrders.forEach((order) => markOrderAlerted(order.id));
          } else {
            pendingOrders.forEach((order) => {
              if (!seenPendingIds.current.has(order.id) && !hasOrderBeenAlerted(order.id)) {
                notifyNewOrderAlert(order, "New restaurant order");
              }
            });
          }
          seenPendingIds.current = new Set(pendingOrders.map((order) => order.id));
        }
        setOrders(nextOrders);
        setTotal(nested?.total || 0);
      } catch {
        setOrders([]);
      } finally {
        setIsLoading(false);
      }
    },
    [page, search, statusFilter],
  );

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      loadOrders(false);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [loadOrders]);

  useEffect(() => {
    if (!user) return;

    return subscribeToOrderEvents({
      tenantId: tenant.tenantId,
      restaurantId: user.restaurantId || undefined,
      roles: [user.role],
    }, (event) => {
      if (!shouldHandleOrderEventForUser(event, { tenantId: tenant.tenantId, restaurantId: user.restaurantId })) {
        return;
      }
      if (event.type === "order.created") {
        notifyOrderEvent(event, "New restaurant order");
      }
      loadOrders(false);
    });
  }, [loadOrders, tenant.tenantId, user]);

  const cs = tenant.locale.currencySymbol;

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      await api.patch(`/admin/orders/${id}/status`, { status: newStatus });
      setOrders((current) =>
        current.map((order) =>
          order.id === id ? { ...order, status: newStatus } : order,
        ),
      );
    } catch {
      await loadOrders();
    }
  };

  const allowedStatuses = [
    { value: "PENDING", label: "Pending" },
    { value: "CONFIRMED", label: "Confirmed" },
    { value: "PREPARING", label: "Preparing" },
    { value: "READY", label: "Ready" },
    { value: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
    { value: "DELIVERED", label: "Delivered" },
    { value: "CANCELLED", label: "Cancelled" },
  ];

  const columns = [
    {
      key: "orderNumber" as const,
      header: "Order #",
      sortable: true,
      render: (order: Order) => (
        <span className="font-bold text-sm">#{order.orderNumber}</span>
      ),
    },
    {
      key: "customerName" as const,
      header: "Customer",
      render: (order: Order) => (
        <div>
          <p className="text-sm font-medium">{order.customerName}</p>
          <p className="text-xs text-text-secondary">{order.customerPhone}</p>
        </div>
      ),
    },
    {
      key: "items" as const,
      header: "Items",
      render: (order: Order) => (
        <p className="text-sm text-text-secondary truncate max-w-[200px]">
          {order.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
        </p>
      ),
    },
    {
      key: "deliveryPartnerName" as const,
      header: "Delivery Partner",
      render: (order: Order) => (
        <div>
          <p className="text-sm font-medium">
            {order.deliveryPartnerName ||
              (order.deliveryPartnerPhone ? "Assigned rider" : "Not assigned")}
          </p>
          {order.deliveryPartnerPhone && (
            <p className="text-xs text-text-secondary">
              {order.deliveryPartnerPhone}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "totalAmount" as const,
      header: "Amount",
      sortable: true,
      render: (order: Order) => (
        <span className="font-semibold text-sm">
          {cs}
          {Number(order.totalAmount || 0).toFixed(2)}
        </span>
      ),
    },
    {
      key: "status" as const,
      header: "Status",
      render: (order: Order) => (
        <select
          value={order.status}
          onChange={(event) => updateStatus(order.id, event.target.value)}
          className={`cursor-pointer rounded-full border px-2 py-1 text-xs font-semibold outline-none ${
            order.status === "DELIVERED"
              ? "border-success/20 bg-success/10 text-success"
              : order.status === "CANCELLED"
                ? "border-danger/20 bg-danger/10 text-danger"
                : "border-border-light bg-surface-light text-text-primary hover:border-primary"
          }`}
          disabled={
            order.status === "DELIVERED" || order.status === "CANCELLED"
          }
        >
          {allowedStatuses.map((status) => (
            <option key={status.value} value={status.value}>
              {status.label}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: "orderType" as const,
      header: "Type",
      render: (order: Order) => (
        <span className="text-xs uppercase">
          {order.orderType.replace("_", " ")}
        </span>
      ),
    },
    {
      key: "createdAt" as const,
      header: "Date",
      sortable: true,
      render: (order: Order) => (
        <span className="text-xs text-text-secondary">
          {format(new Date(order.createdAt), "dd MMM, hh:mm a")}
        </span>
      ),
    },
    {
      key: "id" as const,
      header: "",
      render: (order: Order) => (
        <a
          href={`/restaurant/orders/${order.id}`}
          className="text-primary hover:underline text-xs font-medium flex items-center gap-1"
        >
          <Eye size={14} /> View
        </a>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Orders" />
      <div className="p-4 sm:p-6">
        <PageHeader
          title="Order Management"
          breadcrumbs={[
            { label: "Dashboard", href: "/dashboard" },
            { label: "Orders" },
          ]}
          actions={
            <Button variant="outline" size="sm" icon={<Download size={16} />}>
              Export
            </Button>
          }
        />

        {/* Filters */}
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 mb-6">
          <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-sm">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary"
            />
            <input
              type="text"
              placeholder="Search orders..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && loadOrders()}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border-light bg-surface-light focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none"
            />
          </div>
          <div className="w-full sm:w-48">
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: "ALL", label: "All Status" },
                { value: "PENDING", label: "Pending" },
                { value: "CONFIRMED", label: "Confirmed" },
                { value: "PREPARING", label: "Preparing" },
                { value: "READY", label: "Ready" },
                { value: "DELIVERED", label: "Delivered" },
                { value: "CANCELLED", label: "Cancelled" },
              ]}
            />
          </div>
        </div>

        <DataTable
          columns={columns}
          data={orders}
          isLoading={isLoading}
          emptyMessage="No orders found"
          pageSize={20}
          mobileRender={(order) => (
            <div className="rounded-xl border border-border-light bg-surface-light p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm">#{order.orderNumber}</span>
                    <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-bg-light font-medium text-text-secondary">
                      {order.orderType.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">
                    {format(new Date(order.createdAt), "dd MMM, hh:mm a")}
                  </p>
                </div>
                <span className="font-bold text-sm shrink-0">
                  {cs}
                  {Number(order.totalAmount || 0).toFixed(2)}
                </span>
              </div>

              <div className="text-xs space-y-1">
                <p className="font-medium text-text-primary">
                  {order.customerName}
                  {order.customerPhone ? ` · ${order.customerPhone}` : ""}
                </p>
                <p className="text-text-secondary line-clamp-2">
                  {order.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
                </p>
                <p className="text-text-secondary">
                  Rider:{" "}
                  {order.deliveryPartnerName ||
                    (order.deliveryPartnerPhone ? "Assigned rider" : "Not assigned")}
                  {order.deliveryPartnerPhone ? ` (${order.deliveryPartnerPhone})` : ""}
                </p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2 border-t border-border-light">
                <select
                  value={order.status}
                  onChange={(event) => updateStatus(order.id, event.target.value)}
                  className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-semibold outline-none ${
                    order.status === "DELIVERED"
                      ? "border-success/20 bg-success/10 text-success"
                      : order.status === "CANCELLED"
                        ? "border-danger/20 bg-danger/10 text-danger"
                        : "border-border-light bg-surface-light text-text-primary hover:border-primary"
                  }`}
                  disabled={
                    order.status === "DELIVERED" || order.status === "CANCELLED"
                  }
                >
                  {allowedStatuses.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>

                <a
                  href={`/restaurant/orders/${order.id}`}
                  className="text-primary hover:underline text-xs font-semibold flex items-center gap-1 py-1 px-2"
                >
                  <Eye size={14} /> View
                </a>
              </div>
            </div>
          )}
        />
      </div>
    </div>
  );
}
