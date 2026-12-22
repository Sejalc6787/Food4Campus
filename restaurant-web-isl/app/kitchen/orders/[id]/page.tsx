"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Badge, Checkbox } from "@/components/ui";
import { api } from "@/lib/api/client";
import { useTenant } from "@/lib/whitelabel";
import {
  ArrowLeft, Printer, Clock, User, MapPin, Phone,
  CheckCircle2, Package,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

interface OrderDetail {
  id: string;
  orderId: string;
  orderNumber: string;
  status: string;
  customerName: string;
  customerPhone: string;
  orderType: string;
  total: number;
  totalQuantity?: number;
  specialInstructions?: string;
  createdAt: string;
  estimatedPrepTime?: number;
  timeRemainingMinutes?: number | null;
  statusHistory?: Array<{
    id: string;
    status: string;
    note?: string;
    createdAt: string;
  }>;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    price: number;
    customizations?: string[];
    notes?: string;
    isPrepared?: boolean;
  }>;
  address?: {
    line1: string;
    line2?: string;
    city: string;
    pincode: string;
  };
}

interface OrderDetailResponse {
  data: OrderDetail;
}

const statusBadge: Record<string, { label: string; variant: "warning" | "info" | "primary" | "success" | "danger" }> = {
  PENDING: { label: "New", variant: "warning" },
  CONFIRMED: { label: "Confirmed", variant: "info" },
  PREPARING: { label: "Preparing", variant: "primary" },
  READY: { label: "Ready", variant: "success" },
  OUT_FOR_DELIVERY: { label: "On the Way", variant: "success" },
  DELIVERED: { label: "Delivered", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
};

export default function KitchenOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tenant = useTenant();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [preparedItems, setPreparedItems] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadOrder();
  }, [params.id]);

  const loadOrder = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<OrderDetailResponse>(`/kitchen/orders/${params.id}`);
      setOrder(res.data);
      const prepared = new Set<string>();
      res.data?.items?.forEach((item) => {
        if (item.isPrepared) prepared.add(item.id);
      });
      setPreparedItems(prepared);
    } catch {
      router.push("/admin/kitchen");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleItemPrepared = (itemId: string) => {
    setPreparedItems((prev) => {
      const next = new Set(prev);
      if (next.has(itemId)) {
        next.delete(itemId);
      } else {
        next.add(itemId);
      }
      return next;
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const cs = tenant.locale.currencySymbol;
  const badge = order ? statusBadge[order.status] || { label: order.status, variant: "default" as const } : null;
  const allPrepared = order ? order.items.every((item) => preparedItems.has(item.id)) : false;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg-light">
        <Header title="Order Detail" />
        <div className="p-6">
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-32 rounded-xl bg-border-light/40 animate-pulse" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!order) return null;

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title={`Order #${order.orderNumber}`} />
      <div className="p-4 sm:p-6 max-w-3xl">
        <PageHeader
          title={`KOT — #${order.orderNumber}`}
          breadcrumbs={[
            { label: "Kitchen", href: "/admin/kitchen" },
            { label: `Order #${order.orderNumber}` },
          ]}
          actions={
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" icon={<Printer size={16} />} onClick={handlePrint}>
                Print KOT
              </Button>
              <Button variant="outline" size="sm" icon={<ArrowLeft size={16} />} onClick={() => router.push("/admin/kitchen")}>
                Back
              </Button>
            </div>
          }
        />

        {/* Order header */}
        <div className="bg-surface-light rounded-xl border border-border-light p-4 sm:p-5 mb-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between mb-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3 mb-1">
                <h2 className="text-lg font-bold">#{order.orderNumber}</h2>
                {badge && <Badge variant={badge.variant}>{badge.label}</Badge>}
              </div>
              <p className="text-xs text-text-secondary mb-1 break-all">Order ID: {order.orderId}</p>
              <p className="text-sm text-text-secondary flex items-center gap-1.5">
                <Clock size={14} className="shrink-0" />
                <span>{format(new Date(order.createdAt), "dd MMM yyyy, hh:mm a")} · {formatDistanceToNow(new Date(order.createdAt), { addSuffix: true })}</span>
              </p>
            </div>
            <span className="self-start text-xs font-semibold uppercase px-2 py-1 rounded bg-bg-light shrink-0">
              {order.orderType.replace("_", " ")}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-sm">
            <div className="flex items-center gap-2 text-text-secondary">
              <User size={14} className="shrink-0" />
              <span className="truncate">{order.customerName}</span>
            </div>
            <div className="flex items-center gap-2 text-text-secondary">
              <Phone size={14} className="shrink-0" />
              <span>{order.customerPhone}</span>
            </div>
            {order.address && (
              <div className="flex items-start gap-2 text-text-secondary sm:col-span-2">
                <MapPin size={14} className="mt-0.5 shrink-0" />
                <span>{order.address.line1}{order.address.line2 ? `, ${order.address.line2}` : ""}, {order.address.city} - {order.address.pincode}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-text-secondary">
              <Package size={14} />
              <span>{order.totalQuantity ?? order.items.reduce((sum, item) => sum + item.quantity, 0)} total items</span>
            </div>
            {typeof order.timeRemainingMinutes === "number" && (
              <div className="flex items-center gap-2 text-text-secondary">
                <Clock size={14} />
                <span>{order.timeRemainingMinutes} min remaining</span>
              </div>
            )}
          </div>
        </div>

        {/* Special instructions */}
        {order.specialInstructions && (
          <div className="bg-warning/5 border border-warning/20 rounded-xl p-4 mb-4">
            <p className="text-sm font-semibold text-warning mb-1">⚠️ Special Instructions</p>
            <p className="text-sm">{order.specialInstructions}</p>
          </div>
        )}

        {/* Items checklist */}
        <div className="bg-surface-light rounded-xl border border-border-light overflow-hidden mb-4">
          <div className="px-5 py-3 border-b border-border-light flex items-center justify-between">
            <h3 className="font-semibold text-sm">Items ({order.items.length})</h3>
            <span className="text-xs text-text-secondary">
              {preparedItems.size}/{order.items.length} prepared
            </span>
          </div>
          <div className="divide-y divide-border-light">
            {order.items.map((item) => (
              <div
                key={item.id}
                className={`flex items-start gap-4 px-5 py-4 transition-colors ${
                  preparedItems.has(item.id) ? "bg-green-50/50" : ""
                }`}
              >
                <Checkbox
                  checked={preparedItems.has(item.id)}
                  onChange={() => toggleItemPrepared(item.id)}
                />
                <div className="flex-1 min-w-0">
                  <p className={`text-sm font-medium ${preparedItems.has(item.id) ? "line-through text-text-secondary" : ""}`}>
                    <span className="text-primary font-bold">{item.quantity}×</span> {item.name}
                  </p>
                  {item.customizations && item.customizations.length > 0 && (
                    <p className="text-xs text-text-secondary mt-0.5">
                      {item.customizations.join(" · ")}
                    </p>
                  )}
                  {item.notes && (
                    <p className="text-xs text-warning font-medium mt-1">📝 {item.notes}</p>
                  )}
                </div>
                <span className="text-sm font-semibold whitespace-nowrap">
                  {cs}{(item.price * item.quantity).toFixed(0)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Total */}
        <div className="bg-surface-light rounded-xl border border-border-light p-5 mb-4">
          <div className="flex items-center justify-between">
            <span className="font-semibold">Total</span>
            <span className="text-lg font-bold">{cs}{order.total}</span>
          </div>
        </div>

        {order.statusHistory && order.statusHistory.length > 0 && (
          <div className="bg-surface-light rounded-xl border border-border-light overflow-hidden mb-4">
            <div className="px-5 py-3 border-b border-border-light">
              <h3 className="font-semibold text-sm">Status Updates</h3>
            </div>
            <div className="divide-y divide-border-light">
              {order.statusHistory.map((entry) => (
                <div key={entry.id} className="px-5 py-4">
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <span className="text-sm font-semibold">{entry.status.replaceAll("_", " ")}</span>
                    <span className="text-xs text-text-secondary">
                      {format(new Date(entry.createdAt), "dd MMM, hh:mm a")}
                    </span>
                  </div>
                  {entry.note && <p className="text-xs text-text-secondary">{entry.note}</p>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick actions */}
        {allPrepared && order.status === "PREPARING" && (
          <Button
            className="w-full"
            size="lg"
            icon={<CheckCircle2 size={18} />}
            onClick={async () => {
              await api.post(`/kitchen/orders/${order.id}/ready`);
              router.push("/admin/kitchen");
            }}
          >
            All Items Prepared — Mark Ready
          </Button>
        )}
      </div>
    </div>
  );
}
