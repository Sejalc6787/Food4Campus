"use client";

import { useCallback, useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Badge, Select, EmptyState } from "@/components/ui";
import { DataTable } from "@/components/ui/data-table";
import { useTenant } from "@/lib/whitelabel";
import { api } from "@/lib/api/client";
import { notifyOrderEvent } from "@/lib/realtime/order-alerts";
import { subscribeToOrderEvents } from "@/lib/realtime/order-socket";
import { Search, Eye, Download } from "lucide-react";
import { format } from "date-fns";

interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone?: string | null;
  restaurantName: string;
  deliveryPartnerName?: string | null;
  deliveryPartnerPhone?: string | null;
  totalAmount: number;
  status: string;
  orderType: string;
  paymentMethod: string;
  createdAt: string;
}

const statusBadge: Record<
  string,
  {
    label: string;
    variant: "warning" | "info" | "primary" | "success" | "danger";
  }
> = {
  PENDING: { label: "Pending", variant: "warning" },
  CONFIRMED: { label: "Confirmed", variant: "info" },
  PREPARING: { label: "Preparing", variant: "primary" },
  READY: { label: "Ready", variant: "success" },
  OUT_FOR_DELIVERY: { label: "Dispatched", variant: "info" },
  DELIVERED: { label: "Delivered", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
};

export default function AdminOrdersPage() {
  const tenant = useTenant();
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);

  const loadOrders = useCallback(
    async (showLoading = true) => {
      if (showLoading) setIsLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page), limit: "20" });
        if (statusFilter !== "ALL") params.set("status", statusFilter);
        if (search) params.set("search", search);
        const res = await api.get<any>(`/admin/orders?${params}`);
        setOrders(res.data?.orders || []);
        setTotal(res.data?.total || 0);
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
    return subscribeToOrderEvents(
      { tenantId: tenant.tenantId, roles: ["ADMIN"] },
      (event) => {
        if (event.order.tenantId !== tenant.tenantId) return;
        notifyOrderEvent(event, "New admin order");
        loadOrders(false);
      },
    );
  }, [loadOrders, tenant.tenantId]);

  const cs = tenant.locale.currencySymbol;

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      await api.patch(`/admin/orders/${id}/status`, { status: newStatus });
      // Update local state instead of full reload for snappier experience
      setOrders((current) =>
        current.map((o) => (o.id === id ? { ...o, status: newStatus } : o)),
      );
    } catch {
      // toast.error("Failed to update status");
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
      render: (o: AdminOrder) => (
        <span className="font-bold text-sm">#{o.orderNumber}</span>
      ),
    },
    {
      key: "customerName" as const,
      header: "Customer",
      render: (o: AdminOrder) => (
        <div>
          <p className="text-sm font-medium">{o.customerName}</p>
          {o.customerPhone && (
            <p className="text-xs text-text-secondary">{o.customerPhone}</p>
          )}
        </div>
      ),
    },
    {
      key: "restaurantName" as const,
      header: "Restaurant",
      render: (o: AdminOrder) => (
        <span className="text-sm text-text-secondary">{o.restaurantName}</span>
      ),
    },
    {
      key: "deliveryPartnerName" as const,
      header: "Delivery Partner",
      render: (o: AdminOrder) => (
        <div>
          <p className="text-sm font-medium">
            {o.deliveryPartnerName ||
              (o.deliveryPartnerPhone ? "Assigned rider" : "Not assigned")}
          </p>
          {o.deliveryPartnerPhone && (
            <p className="text-xs text-text-secondary">
              {o.deliveryPartnerPhone}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "totalAmount" as const,
      header: "Amount",
      sortable: true,
      render: (o: AdminOrder) => (
        <span className="font-semibold text-sm">
          {cs}
          {Number(o.totalAmount || 0).toFixed(2)}
        </span>
      ),
    },
    {
      key: "status" as const,
      header: "Status",
      render: (o: AdminOrder) => (
        <select
          value={o.status}
          onChange={(e) => updateStatus(o.id, e.target.value)}
          className={`text-xs font-semibold px-2 py-1 rounded-full border outline-none cursor-pointer ${
            o.status === "DELIVERED"
              ? "bg-success/10 text-success border-success/20"
              : o.status === "CANCELLED"
                ? "bg-danger/10 text-danger border-danger/20"
                : "bg-surface-light text-text-primary border-border-light hover:border-primary"
          }`}
          disabled={o.status === "DELIVERED" || o.status === "CANCELLED"}
        >
          {allowedStatuses.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: "orderType" as const,
      header: "Type",
      render: (o: AdminOrder) => (
        <span className="text-xs uppercase">
          {o.orderType.replace("_", " ")}
        </span>
      ),
    },
    {
      key: "createdAt" as const,
      header: "Date",
      sortable: true,
      render: (o: AdminOrder) => (
        <span className="text-xs text-text-secondary">
          {format(new Date(o.createdAt), "dd MMM, hh:mm a")}
        </span>
      ),
    },
    {
      key: "id" as const,
      header: "",
      render: (o: AdminOrder) => (
        <a
          href={`/admin/orders/${o.id}`}
          className="text-primary hover:underline text-xs font-medium flex items-center gap-1"
        >
          <Eye size={14} /> View
        </a>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="All Orders" />
      <div className="p-6">
        <PageHeader
          title="Platform Orders"
          breadcrumbs={[
            { label: "Admin", href: "/admin" },
            { label: "Orders" },
          ]}
          actions={
            <Button variant="outline" size="sm" icon={<Download size={16} />}>
              Export
            </Button>
          }
        />

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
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
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border-light focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none"
            />
          </div>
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

        <DataTable
          columns={columns}
          data={orders}
          isLoading={isLoading}
          emptyMessage="No orders found"
        />
      </div>
    </div>
  );
}
