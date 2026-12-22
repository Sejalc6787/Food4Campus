"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Badge } from "@/components/ui";
import { api } from "@/lib/api/client";
import { notifyOrderEvent, shouldHandleOrderEventForUser } from "@/lib/realtime/order-alerts";
import { subscribeToOrderEvents } from "@/lib/realtime/order-socket";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useTenant } from "@/lib/whitelabel";
import {
  ArrowLeft,
  Printer,
  Clock,
  User,
  MapPin,
  Phone,
  CreditCard,
  Undo2,
  Package,
} from "lucide-react";
import { format } from "date-fns";

interface OrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  deliveryPartnerName?: string;
  deliveryPartnerPhone?: string;
  deliveryLatitude?: number;
  deliveryLongitude?: number;
  deliveryLastSeenAt?: string;
  orderType: string;
  totalAmount: number;
  subtotal: number;
  deliveryFee?: number;
  packagingFee?: number;
  tax?: number;
  discount?: number;
  specialInstructions?: string;
  paymentMethod: string;
  paymentStatus: string;
  createdAt: string;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    price: number;
    customizations?: string[];
  }>;
  address?: {
    line1: string;
    line2?: string;
    city: string;
    pincode: string;
    latitude?: number;
    longitude?: number;
  };
  statusHistory: Array<{
    status: string;
    timestamp: string;
    note?: string;
  }>;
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

function osmEmbedUrl(latitude: number, longitude: number) {
  const delta = 0.006;
  const bbox = [
    longitude - delta,
    latitude - delta,
    longitude + delta,
    latitude + delta,
  ].join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik&marker=${latitude},${longitude}`;
}

function printReceipt(order: OrderDetail, currencySymbol: string) {
  const escapeHtml = (value: unknown) =>
    String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const money = (value: unknown) =>
    `${currencySymbol}${Number(value || 0).toFixed(0)}`;
  const rows = order.items
    .map(
      (item) => `
        <tr>
          <td>${escapeHtml(item.name)} x${item.quantity}</td>
          <td style="text-align:right">${money(item.price * item.quantity)}</td>
        </tr>`,
    )
    .join("");
  const feeRows = [
    ["Subtotal", order.subtotal],
    ["Delivery Fee", order.deliveryFee],
    ["Packaging Fee", order.packagingFee],
    ["Tax", order.tax],
    ["Discount", order.discount ? -Number(order.discount) : 0],
  ]
    .filter(([, value]) => Number(value || 0) !== 0)
    .map(
      ([label, value]) => `
        <tr>
          <td>${label}</td>
          <td style="text-align:right">${Number(value) < 0 ? "-" : ""}${money(Math.abs(Number(value || 0)))}</td>
        </tr>`,
    )
    .join("");

  const popup = window.open("", "dharfar-receipt", "width=420,height=680");
  if (!popup) return;
  popup.document.write(`
    <!doctype html>
    <html>
      <head>
        <title>Food4Campus Receipt ${escapeHtml(order.orderNumber)}</title>
        <style>
          body { font-family: Arial, sans-serif; color: #111827; margin: 20px; }
          h1 { font-size: 20px; margin: 0 0 8px; }
          p { margin: 4px 0; font-size: 13px; }
          table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 13px; }
          td { border-bottom: 1px solid #e5e7eb; padding: 8px 0; vertical-align: top; }
          .total td { border-bottom: 0; font-size: 16px; font-weight: 800; padding-top: 12px; }
          .muted { color: #64748b; }
        </style>
      </head>
      <body>
        <h1>Food4Campus Receipt</h1>
        <p><b>Order:</b> #${escapeHtml(order.orderNumber)}</p>
        <p><b>Status:</b> ${escapeHtml(order.status)}</p>
        <p><b>Payment:</b> ${escapeHtml(order.paymentMethod)} · ${escapeHtml(order.paymentStatus)}</p>
        <p><b>Customer:</b> ${escapeHtml(order.customerName)} ${order.customerPhone ? `· ${escapeHtml(order.customerPhone)}` : ""}</p>
        <p class="muted">${escapeHtml(format(new Date(order.createdAt), "dd MMM yyyy, hh:mm a"))}</p>
        <table><tbody>${rows}</tbody></table>
        <table><tbody>${feeRows}<tr class="total"><td>Total</td><td style="text-align:right">${money(order.totalAmount)}</td></tr></tbody></table>
      </body>
    </html>
  `);
  popup.document.close();
  popup.focus();
  popup.print();
}

export default function ManagerOrderDetailPage() {
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const tenant = useTenant();
  const user = useAuthStore((state) => state.user);
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const isAdminRoute = pathname.startsWith("/admin/");
  const orderId = String(params.id);
  const ordersBasePath = isAdminRoute ? "/admin/orders" : "/restaurant/orders";
  const rootCrumb = isAdminRoute
    ? { label: "Admin", href: "/admin" }
    : { label: "Dashboard", href: "/dashboard" };

  const loadOrder = useCallback(
    async (showLoading = true) => {
      if (showLoading) setIsLoading(true);
      try {
        const res = await api.get<any>(`/admin/orders/${orderId}`);
        setOrder(res.data);
      } catch {
        router.push(ordersBasePath);
      } finally {
        setIsLoading(false);
      }
    },
    [orderId, ordersBasePath, router],
  );

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      loadOrder(false);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [loadOrder]);

  useEffect(() => {
    return subscribeToOrderEvents(
      {
        tenantId: tenant.tenantId,
        restaurantId: user?.restaurantId || undefined,
        roles: isAdminRoute ? ["ADMIN"] : user?.role ? [user.role] : [],
      },
      (event) => {
        if (
          !shouldHandleOrderEventForUser(event, {
            tenantId: tenant.tenantId,
            restaurantId: isAdminRoute ? undefined : user?.restaurantId,
          })
        ) {
          return;
        }
        notifyOrderEvent(
          event,
          isAdminRoute ? "New admin order" : "New restaurant order",
        );
        if (event.order.id === orderId) loadOrder(false);
      },
    );
  }, [isAdminRoute, loadOrder, orderId, tenant.tenantId, user]);

  const handleRefund = async () => {
    if (!order || !confirm("Issue a refund for this order?")) return;
    try {
      await api.post(`/admin/orders/${order.id}/refund`);
      loadOrder();
    } catch {}
  };

  const updateStatus = async (newStatus: string) => {
    if (!order || newStatus === order.status) return;
    try {
      await api.patch(`/admin/orders/${order.id}/status`, {
        status: newStatus,
      });
      setOrder({ ...order, status: newStatus });
      await loadOrder();
    } catch {
      await loadOrder();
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

  const cs = tenant.locale.currencySymbol;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg-light">
        <Header title="Order Detail" />
        <div className="p-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="h-32 rounded-xl bg-border-light/40 animate-pulse mb-4"
            />
          ))}
        </div>
      </div>
    );
  }

  if (!order) return null;

  const badge = statusBadge[order.status] || {
    label: order.status,
    variant: "default" as const,
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title={`Order #${order.orderNumber}`} />
      <div className="p-4 sm:p-6 max-w-4xl">
        <PageHeader
          title={`Order #${order.orderNumber}`}
          breadcrumbs={[
            rootCrumb,
            { label: "Orders", href: ordersBasePath },
            { label: `#${order.orderNumber}` },
          ]}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                icon={<Printer size={16} />}
                onClick={() => printReceipt(order, cs)}
              >
                Print Receipt
              </Button>
              {order.status === "DELIVERED" && (
                <Button
                  variant="danger"
                  size="sm"
                  icon={<Undo2 size={16} />}
                  onClick={handleRefund}
                >
                  Refund
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                icon={<ArrowLeft size={16} />}
                onClick={() => router.push(ordersBasePath)}
              >
                Back
              </Button>
            </div>
          }
        />

        <div className="grid lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Main content */}
          <div className="lg:col-span-2 min-w-0 space-y-4">
            {/* Order info */}
            <div className="bg-surface-light rounded-xl border border-border-light p-4 sm:p-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-4">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <h2 className="text-lg font-bold">#{order.orderNumber}</h2>
                  <Badge variant={badge.variant}>{badge.label}</Badge>
                  <select
                    value={order.status}
                    onChange={(event) => updateStatus(event.target.value)}
                    className={`cursor-pointer rounded-full border px-2 py-1 text-xs font-semibold outline-none ${
                      order.status === "DELIVERED"
                        ? "border-success/20 bg-success/10 text-success"
                        : order.status === "CANCELLED"
                          ? "border-danger/20 bg-danger/10 text-danger"
                          : "border-border-light bg-surface-light text-text-primary hover:border-primary"
                    }`}
                    disabled={
                      order.status === "DELIVERED" ||
                      order.status === "CANCELLED"
                    }
                  >
                    {allowedStatuses.map((status) => (
                      <option key={status.value} value={status.value}>
                        {status.label}
                      </option>
                    ))}
                  </select>
                  <span className="text-xs uppercase px-2 py-0.5 rounded bg-bg-light font-medium">
                    {order.orderType.replace("_", " ")}
                  </span>
                </div>
                <p className="text-xs text-text-secondary">
                  {format(new Date(order.createdAt), "dd MMM yyyy, hh:mm a")}
                </p>
              </div>

              {order.specialInstructions && (
                <div className="bg-warning/5 border border-warning/20 rounded-lg p-3 mb-4">
                  <p className="text-xs font-semibold text-warning">
                    Special Instructions
                  </p>
                  <p className="text-sm mt-0.5">{order.specialInstructions}</p>
                </div>
              )}

              {/* Items */}
              <div className="border border-border-light rounded-lg overflow-x-auto">
                <table className="w-full min-w-[420px] text-sm">
                  <thead className="bg-bg-light">
                    <tr>
                      <th className="text-left px-3 sm:px-4 py-2 font-medium text-text-secondary">
                        Item
                      </th>
                      <th className="text-center px-3 sm:px-4 py-2 font-medium text-text-secondary w-16">
                        Qty
                      </th>
                      <th className="text-right px-3 sm:px-4 py-2 font-medium text-text-secondary w-20 sm:w-24">
                        Price
                      </th>
                      <th className="text-right px-3 sm:px-4 py-2 font-medium text-text-secondary w-20 sm:w-24">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-light">
                    {order.items.map((item) => (
                      <tr key={item.id}>
                        <td className="px-3 sm:px-4 py-3">
                          <p className="font-medium">{item.name}</p>
                          {item.customizations &&
                            item.customizations.length > 0 && (
                              <p className="text-xs text-text-secondary">
                                {item.customizations.join(", ")}
                              </p>
                            )}
                        </td>
                        <td className="px-3 sm:px-4 py-3 text-center">
                          {item.quantity}
                        </td>
                        <td className="px-3 sm:px-4 py-3 text-right">
                          {cs}
                          {item.price}
                        </td>
                        <td className="px-3 sm:px-4 py-3 text-right font-medium">
                          {cs}
                          {(item.price * item.quantity).toFixed(0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Totals */}
              <div className="mt-4 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Subtotal</span>
                  <span>
                    {cs}
                    {order.subtotal}
                  </span>
                </div>
                {order.deliveryFee !== undefined && order.deliveryFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Delivery Fee</span>
                    <span>
                      {cs}
                      {order.deliveryFee}
                    </span>
                  </div>
                )}
                {order.packagingFee !== undefined && order.packagingFee > 0 && (
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Packing Fee</span>
                    <span>
                      {cs}
                      {order.packagingFee}
                    </span>
                  </div>
                )}
                {order.tax !== undefined && order.tax > 0 && (
                  <div className="flex justify-between">
                    <span className="text-text-secondary">Tax</span>
                    <span>
                      {cs}
                      {order.tax}
                    </span>
                  </div>
                )}
                {order.discount !== undefined && order.discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Discount</span>
                    <span>
                      -{cs}
                      {order.discount}
                    </span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-base pt-2 border-t border-border-light">
                  <span>Total</span>
                  <span>
                    {cs}
                    {Number(order.totalAmount || 0).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4">
            {/* Customer */}
            <div className="bg-surface-light rounded-xl border border-border-light p-5">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <User size={16} /> Customer
              </h3>
              <div className="space-y-2 text-sm">
                <p className="font-medium">{order.customerName}</p>
                <p className="flex items-center gap-2 text-text-secondary">
                  <Phone size={12} />
                  {order.customerPhone}
                </p>
                {order.customerEmail && (
                  <p className="text-text-secondary text-xs">
                    {order.customerEmail}
                  </p>
                )}
              </div>
            </div>

            {/* Delivery Address */}
            {order.address && (
              <div className="bg-surface-light rounded-xl border border-border-light p-5">
                <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                  <MapPin size={16} /> Delivery Address
                </h3>
                <p className="text-sm text-text-secondary">
                  {order.address.line1}
                  {order.address.line2 && (
                    <>
                      <br />
                      {order.address.line2}
                    </>
                  )}
                  <br />
                  {order.address.city} - {order.address.pincode}
                </p>
                {order.address.latitude != null &&
                  order.address.longitude != null && (
                    <>
                      <iframe
                        className="mt-3 h-40 w-full rounded-lg border border-border-light"
                        src={osmEmbedUrl(
                          order.address.latitude,
                          order.address.longitude,
                        )}
                        loading="lazy"
                        title="Customer location"
                      />
                      <a
                        className="mt-3 inline-block text-sm font-semibold text-primary hover:underline"
                        href={`https://www.google.com/maps/search/?api=1&query=${order.address.latitude},${order.address.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open customer location
                      </a>
                    </>
                  )}
              </div>
            )}

            {(order.deliveryPartnerName ||
              order.deliveryLatitude ||
              order.deliveryLongitude) && (
              <div className="bg-surface-light rounded-xl border border-border-light p-5">
                <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                  <MapPin size={16} /> Delivery Partner
                </h3>
                <div className="space-y-2 text-sm">
                  <p className="font-medium">
                    {order.deliveryPartnerName ?? "Assigned rider"}
                  </p>
                  {order.deliveryPartnerPhone && (
                    <p className="flex items-center gap-2 text-text-secondary">
                      <Phone size={12} />
                      {order.deliveryPartnerPhone}
                    </p>
                  )}
                  {order.deliveryLatitude != null &&
                  order.deliveryLongitude != null ? (
                    <>
                      <iframe
                        className="h-40 w-full rounded-lg border border-border-light"
                        src={osmEmbedUrl(
                          order.deliveryLatitude,
                          order.deliveryLongitude,
                        )}
                        loading="lazy"
                        title="Delivery partner live location"
                      />
                      <a
                        className="text-primary hover:underline text-sm font-semibold"
                        href={`https://www.google.com/maps/search/?api=1&query=${order.deliveryLatitude},${order.deliveryLongitude}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Open live rider location
                      </a>
                      {order.deliveryLastSeenAt && (
                        <p className="text-xs text-text-secondary">
                          Last ping:{" "}
                          {format(
                            new Date(order.deliveryLastSeenAt),
                            "hh:mm:ss a",
                          )}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-text-secondary">
                      Waiting for delivery app location ping.
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Payment */}
            <div className="bg-surface-light rounded-xl border border-border-light p-5">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <CreditCard size={16} /> Payment
              </h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-text-secondary">Method</span>
                  <span className="font-medium capitalize">
                    {order.paymentMethod.replace("_", " ")}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-text-secondary">Status</span>
                  <Badge
                    variant={
                      order.paymentStatus === "PAID" ? "success" : "warning"
                    }
                  >
                    {order.paymentStatus}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Status history */}
            <div className="bg-surface-light rounded-xl border border-border-light p-5">
              <h3 className="font-semibold text-sm mb-3 flex items-center gap-2">
                <Clock size={16} /> Timeline
              </h3>
              {order.statusHistory && order.statusHistory.length > 0 ? (
                <div className="space-y-3">
                  {order.statusHistory.map((entry, i) => {
                    const entryBadge = statusBadge[entry.status];
                    return (
                      <div key={i} className="flex gap-3">
                        <div className="flex flex-col items-center">
                          <div
                            className={`w-2.5 h-2.5 rounded-full mt-1.5 ${
                              i === 0 ? "bg-primary" : "bg-border-light"
                            }`}
                          />
                          {i < order.statusHistory.length - 1 && (
                            <div className="w-px flex-1 bg-border-light mt-1" />
                          )}
                        </div>
                        <div className="pb-3">
                          <p className="text-sm font-medium">
                            {entryBadge?.label || entry.status}
                          </p>
                          <p className="text-xs text-text-secondary">
                            {format(
                              new Date(entry.timestamp),
                              "dd MMM, hh:mm a",
                            )}
                          </p>
                          {entry.note && (
                            <p className="text-xs text-text-secondary mt-0.5">
                              {entry.note}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-text-secondary">
                  No history available
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
