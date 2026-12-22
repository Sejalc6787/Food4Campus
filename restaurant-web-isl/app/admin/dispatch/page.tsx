"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Badge, Button } from "@/components/ui";
import { api } from "@/lib/api/client";
import { subscribeToOrderEvents } from "@/lib/realtime/order-socket";
import { useTenant } from "@/lib/whitelabel";
import {
  AlertTriangle,
  Clock,
  MapPin,
  RefreshCw,
  UserCheck,
} from "lucide-react";
import { toast } from "sonner";

interface DispatchOrder {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  paymentMethod?: string | null;
  customerName: string;
  customerPhone: string | null;
  restaurantName: string;
  restaurantAddress: string;
  deliveryAddress: string | null;
  deliveryPartnerId: string | null;
  deliveryPartnerName: string | null;
  deliveryPartnerPhone: string | null;
  createdAt: string;
}

interface DeliverymanOption {
  id: string;
  name: string | null;
  phone: string;
  isVerified: boolean;
  isOnline?: boolean;
  activeOrderCount?: number;
  lastSeenAt?: string | null;
  zoneId?: string | null;
}

const FILTERS = [
  { value: "ACTIVE", label: "Active Orders" },
  { value: "UNASSIGNED", label: "Unassigned" },
  { value: "ALL", label: "All" },
];

const COLUMNS = [
  { key: "UNASSIGNED", title: "Unassigned", hint: "Needs rider", tone: "border-warning/30 bg-warning/5" },
  { key: "READY", title: "Ready", hint: "Pickup due", tone: "border-success/30 bg-success/5" },
  { key: "ACTIVE", title: "Assigned", hint: "In progress", tone: "border-info/30 bg-info/5" },
  { key: "RISK", title: "Late Risk", hint: "Needs attention", tone: "border-danger/30 bg-danger/5" },
];

const statusVariant = (status: string) => {
  if (status === "READY") return "success";
  if (status === "OUT_FOR_DELIVERY") return "info";
  if (status === "PREPARING") return "primary";
  return "warning";
};

export default function AdminDispatchPage() {
  const tenant = useTenant();
  const [orders, setOrders] = useState<DispatchOrder[]>([]);
  const [deliverymen, setDeliverymen] = useState<DeliverymanOption[]>([]);
  const [filter, setFilter] = useState("ACTIVE");
  const [loading, setLoading] = useState(true);
  const [autoAssigning, setAutoAssigning] = useState(false);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);

  const loadDispatch = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<any>("/admin/dispatch/orders", { params: { status: filter } });
      setOrders(res.data?.orders || []);
      setDeliverymen(res.data?.deliverymen || []);
      setLastUpdatedAt(new Date());
    } catch {
      toast.error("Failed to load dispatch board");
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  useEffect(() => {
    loadDispatch();
  }, [loadDispatch]);

  useEffect(() => {
    return subscribeToOrderEvents(
      { tenantId: tenant.tenantId, roles: ["ADMIN"] },
      (event) => {
        if (event.order.tenantId !== tenant.tenantId) return;
        if (
          [
            "order.created",
            "order.accepted",
            "order.preparing",
            "order.ready",
            "order.assigned",
            "order.assignment_cleared",
            "order.assignment_rejected",
            "order.out_for_delivery",
            "order.delivered",
            "order.cancelled",
          ].includes(event.type)
        ) {
          loadDispatch();
        }
      },
    );
  }, [loadDispatch, tenant.tenantId]);

  const metrics = useMemo(() => {
    const unassigned = orders.filter((order) => !order.deliveryPartnerId).length;
    const ready = orders.filter((order) => order.status === "READY").length;
    const assigned = orders.filter((order) => Boolean(order.deliveryPartnerId)).length;
    const risk = orders.filter(isLateRisk).length;
    const onlineRiders = deliverymen.filter((rider) => rider.isOnline).length;
    return { unassigned, ready, assigned, risk, onlineRiders };
  }, [orders, deliverymen]);

  const grouped = useMemo(() => {
    return {
      UNASSIGNED: orders.filter((order) => !order.deliveryPartnerId && !isLateRisk(order)),
      READY: orders.filter((order) => order.status === "READY" && Boolean(order.deliveryPartnerId) && !isLateRisk(order)),
      ACTIVE: orders.filter((order) => order.deliveryPartnerId && order.status !== "READY" && !isLateRisk(order)),
      RISK: orders.filter(isLateRisk),
    };
  }, [orders]);

  const riderOptions = useMemo(() => {
    return [...deliverymen].sort((a, b) => {
      if (Boolean(b.isOnline) !== Boolean(a.isOnline)) return Number(Boolean(b.isOnline)) - Number(Boolean(a.isOnline));
      if (Boolean(b.isVerified) !== Boolean(a.isVerified)) return Number(Boolean(b.isVerified)) - Number(Boolean(a.isVerified));
      return (a.activeOrderCount ?? 0) - (b.activeOrderCount ?? 0);
    });
  }, [deliverymen]);

  const assign = async (orderId: string, deliverymanId: string) => {
    try {
      await api.patch(`/admin/dispatch/orders/${orderId}/assign`, {
        deliverymanId: deliverymanId || null,
      });
      toast.success("Assignment updated");
      await loadDispatch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to assign deliveryman");
    }
  };

  const autoAssign = async () => {
    setAutoAssigning(true);
    try {
      const res = await api.post<any>("/admin/dispatch/auto-assign", {});
      const count = res.data?.assignments?.length ?? 0;
      toast.success(`Auto-assigned ${count} order${count === 1 ? "" : "s"}`);
      await loadDispatch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Auto assignment failed");
    } finally {
      setAutoAssigning(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Dispatch" />
      <main className="p-6">
        <PageHeader
          title="Dispatch Command Center"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Dispatch" }]}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" icon={<RefreshCw size={16} />} onClick={loadDispatch}>
                Refresh
              </Button>
              <Button size="sm" icon={<UserCheck size={16} />} isLoading={autoAssigning} onClick={autoAssign}>
                Auto assign
              </Button>
            </div>
          }
        />

        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2 overflow-x-auto pb-1">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                onClick={() => setFilter(item.value)}
                className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                  filter === item.value
                    ? "bg-primary text-white"
                    : "border border-border-light bg-surface-light text-text-secondary hover:text-text-primary"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-text-secondary">
            {lastUpdatedAt ? `Updated ${lastUpdatedAt.toLocaleTimeString()}` : "Waiting for sync"}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Metric label="Unassigned" value={metrics.unassigned} tone="warning" icon={<AlertTriangle size={18} />} />
          <Metric label="Ready" value={metrics.ready} tone="success" icon={<Clock size={18} />} />
          <Metric label="Assigned" value={metrics.assigned} tone="info" icon={<UserCheck size={18} />} />
          <Metric label="Late Risk" value={metrics.risk} tone="danger" icon={<AlertTriangle size={18} />} />
          <Metric label="Online Riders" value={`${metrics.onlineRiders}/${deliverymen.length}`} tone="primary" icon={<MapPin size={18} />} />
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
          <section>
            {loading ? (
              <div className="rounded-lg border border-border-light bg-surface-light p-8 text-center text-text-secondary">
                Loading dispatch board...
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-lg border border-border-light bg-surface-light p-8 text-center text-text-secondary">
                No dispatch orders found
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 2xl:grid-cols-4">
                {COLUMNS.map((column) => (
                  <DispatchColumn
                    key={column.key}
                    column={column}
                    orders={grouped[column.key as keyof typeof grouped]}
                    currencySymbol={tenant.locale.currencySymbol}
                    riders={riderOptions}
                    onAssign={assign}
                  />
                ))}
              </div>
            )}
          </section>

          <aside className="rounded-lg border border-border-light bg-surface-light p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-black">Delivery partners</h2>
              <Badge variant="info">{deliverymen.length}</Badge>
            </div>
            <div className="space-y-3">
              {riderOptions.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border-light p-4 text-sm text-text-secondary">
                  No active delivery partners found.
                </p>
              ) : (
                riderOptions.map((rider) => <RiderRow key={rider.id} rider={rider} />)
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}

function DispatchColumn({
  column,
  orders,
  currencySymbol,
  riders,
  onAssign,
}: {
  column: (typeof COLUMNS)[number];
  orders: DispatchOrder[];
  currencySymbol: string;
  riders: DeliverymanOption[];
  onAssign: (orderId: string, riderId: string) => Promise<void>;
}) {
  return (
    <div className={`min-h-[480px] rounded-lg border p-3 ${column.tone}`}>
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-black">{column.title}</h2>
          <p className="text-xs text-text-secondary">{column.hint}</p>
        </div>
        <span className="rounded-full bg-surface-light px-2 py-0.5 text-xs font-black">{orders.length}</span>
      </div>
      {orders.length === 0 ? (
        <div className="flex h-36 items-center justify-center rounded-lg border border-dashed border-border-light bg-surface-light/70 text-sm text-text-secondary">
          Clear
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <DispatchCard
              key={order.id}
              order={order}
              currencySymbol={currencySymbol}
              riders={riders}
              onAssign={onAssign}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function DispatchCard({
  order,
  currencySymbol,
  riders,
  onAssign,
}: {
  order: DispatchOrder;
  currencySymbol: string;
  riders: DeliverymanOption[];
  onAssign: (orderId: string, riderId: string) => Promise<void>;
}) {
  const ageMinutes = getAgeMinutes(order.createdAt);
  const late = isLateRisk(order);
  const assignedRider = order.deliveryPartnerId ? riders.find((rider) => rider.id === order.deliveryPartnerId) : null;

  return (
    <article className={`rounded-lg border bg-surface-light p-4 ${late ? "border-danger shadow-sm" : "border-border-light"}`}>
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-sm font-black">#{order.orderNumber}</h3>
            <Badge variant={statusVariant(order.status) as any}>{order.status.replace(/_/g, " ")}</Badge>
          </div>
          <p className="mt-1 text-xs text-text-secondary">
            {ageMinutes} min old · {order.paymentMethod ?? "PAYMENT"}
          </p>
        </div>
        <p className="text-sm font-black">{currencySymbol}{order.total}</p>
      </div>

      {late && (
        <div className="mb-3 flex items-center gap-2 rounded-lg bg-danger/10 px-3 py-2 text-xs font-bold text-danger">
          <AlertTriangle size={14} />
          Needs dispatch attention
        </div>
      )}

      <div className="space-y-2 text-xs text-text-secondary">
        <p><span className="font-semibold text-text-primary">Pickup:</span> {order.restaurantName}</p>
        <p>{order.restaurantAddress || "Restaurant address unavailable"}</p>
        <p><span className="font-semibold text-text-primary">Drop:</span> {order.deliveryAddress || "Customer address unavailable"}</p>
        <p><span className="font-semibold text-text-primary">Customer:</span> {order.customerName}{order.customerPhone ? ` · ${order.customerPhone}` : ""}</p>
      </div>

      <div className="mt-3">
        <label className="mb-1 block text-xs font-bold text-text-secondary">Assign rider</label>
        <select
          className="w-full rounded-lg border border-border-light bg-white px-3 py-2 text-sm outline-none focus:border-primary"
          value={order.deliveryPartnerId || ""}
          onChange={(event) => onAssign(order.id, event.target.value)}
        >
          <option value="">Unassigned</option>
          {riders.map((rider) => {
            const busyWithAnotherOrder = (rider.activeOrderCount ?? 0) > 0 && rider.id !== order.deliveryPartnerId;
            return (
              <option key={rider.id} value={rider.id} disabled={busyWithAnotherOrder || !rider.isVerified}>
                {rider.name || rider.phone} · {rider.isOnline ? "online" : "offline"} · {rider.activeOrderCount ?? 0} active
                {busyWithAnotherOrder ? " · busy" : ""}
                {rider.isVerified ? "" : " · KYC pending"}
              </option>
            );
          })}
        </select>
        {assignedRider && (
          <p className="mt-2 text-xs text-text-secondary">
            {assignedRider.name || assignedRider.phone} · {assignedRider.isOnline ? "online" : "offline"} · {assignedRider.activeOrderCount ?? 0} active
          </p>
        )}
      </div>
    </article>
  );
}

function RiderRow({ rider }: { rider: DeliverymanOption }) {
  const load = rider.activeOrderCount ?? 0;
  const loadTone = load >= 3 ? "danger" : load > 0 ? "warning" : "success";
  return (
    <div className="rounded-lg border border-border-light p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-black">{rider.name || rider.phone}</p>
          <p className="text-xs text-text-secondary">{rider.phone}</p>
        </div>
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${rider.isOnline ? "bg-success" : "bg-border-light"}`} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Badge variant={rider.isOnline ? "success" : "default"}>{rider.isOnline ? "Online" : "Offline"}</Badge>
        <Badge variant={rider.isVerified ? "info" : "warning"}>{rider.isVerified ? "Verified" : "KYC pending"}</Badge>
        <Badge variant={loadTone as any}>{load} active</Badge>
      </div>
      {rider.lastSeenAt && (
        <p className="mt-2 text-xs text-text-secondary">
          Last seen {new Date(rider.lastSeenAt).toLocaleTimeString()}
        </p>
      )}
    </div>
  );
}

function Metric({
  label,
  value,
  tone,
  icon,
}: {
  label: string;
  value: string | number;
  tone: "warning" | "success" | "info" | "danger" | "primary";
  icon: React.ReactNode;
}) {
  const toneClass = {
    warning: "bg-warning/10 text-warning",
    success: "bg-success/10 text-success",
    info: "bg-info/10 text-info",
    danger: "bg-danger/10 text-danger",
    primary: "bg-primary/10 text-primary",
  }[tone];
  return (
    <div className="rounded-lg border border-border-light bg-surface-light p-4">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-semibold text-text-secondary">{label}</span>
        <span className={`rounded-lg p-1.5 ${toneClass}`}>{icon}</span>
      </div>
      <p className="text-2xl font-black">{value}</p>
    </div>
  );
}

function getAgeMinutes(createdAt: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(createdAt).getTime()) / 60000));
}

function isLateRisk(order: DispatchOrder) {
  const age = getAgeMinutes(order.createdAt);
  if (!order.deliveryPartnerId && age >= 15) return true;
  if (order.status === "READY" && age >= 25) return true;
  if (["CONFIRMED", "PREPARING"].includes(order.status) && age >= 35) return true;
  return false;
}
