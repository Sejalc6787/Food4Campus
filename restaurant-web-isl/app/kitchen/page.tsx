"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/layout/header";
import { Badge, Button, EmptyState, StatCard } from "@/components/ui";
import { Modal } from "@/components/ui/modal";
import { api } from "@/lib/api/client";
import {
  getAudioUnlockState,
  playOrderAlertSound,
  subscribeAudioUnlockState,
  unlockNotificationSound,
} from "@/lib/realtime/notification-sound";
import {
  hasOrderBeenAlerted,
  markOrderAlerted,
  notifyNewOrderAlert,
  notifyOrderEvent,
  shouldHandleOrderEventForUser,
} from "@/lib/realtime/order-alerts";
import { subscribeToOrderEvents } from "@/lib/realtime/order-socket";
import { useAuthStore } from "@/lib/stores/auth-store";
import { useKitchenStore, type KitchenOrder, type OrderStatus } from "@/lib/stores/kitchen-store";
import { useTenant } from "@/lib/whitelabel";
import {
  Bell,
  ChefHat,
  CheckCircle2,
  ClipboardList,
  Clock,
  RefreshCw,
  ShoppingBag,
  Timer,
  TrendingUp,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { format, formatDistanceToNow } from "date-fns";

const BOARD_COLUMNS: Array<{
  status: OrderStatus;
  title: string;
  tone: string;
  icon: React.ReactNode;
}> = [
  { status: "PENDING", title: "New", tone: "border-warning/30 bg-warning/5", icon: <Bell size={18} /> },
  { status: "CONFIRMED", title: "Accepted", tone: "border-info/30 bg-info/5", icon: <Clock size={18} /> },
  { status: "PREPARING", title: "Preparing", tone: "border-primary/30 bg-primary/5", icon: <ChefHat size={18} /> },
  { status: "READY", title: "Ready", tone: "border-success/30 bg-success/5", icon: <CheckCircle2 size={18} /> },
];

const STATUS_TABS: Array<{ value: OrderStatus | "ALL"; label: string }> = [
  { value: "ALL", label: "Board" },
  { value: "PENDING", label: "New" },
  { value: "CONFIRMED", label: "Accepted" },
  { value: "PREPARING", label: "Preparing" },
  { value: "READY", label: "Ready" },
];

const PREP_TIMES = [15, 20, 30, 45];
const ETA_TIMES = [15, 20, 30, 45, 60];
const ETA_REASONS = [
  "Kitchen rush",
  "Item needs extra prep",
  "Ingredient refire",
  "Packing delay",
];
const CANCEL_REASONS = [
  "Item unavailable",
  "Kitchen overloaded",
  "Restaurant closing soon",
  "Customer request cannot be fulfilled",
];

const statusBadge: Record<string, { label: string; variant: "warning" | "info" | "primary" | "success" | "danger" }> = {
  PENDING: { label: "New", variant: "warning" },
  CONFIRMED: { label: "Accepted", variant: "info" },
  PREPARING: { label: "Preparing", variant: "primary" },
  READY: { label: "Ready", variant: "success" },
  OUT_FOR_DELIVERY: { label: "On the Way", variant: "success" },
  DELIVERED: { label: "Delivered", variant: "success" },
  CANCELLED: { label: "Cancelled", variant: "danger" },
};

interface KitchenOrderDetail extends KitchenOrder {
  statusHistory?: Array<{
    id: string;
    status: string;
    note?: string | null;
    createdAt: string;
  }>;
}

interface KitchenOrderDetailResponse {
  data: KitchenOrderDetail;
}

export default function KitchenPage() {
  const tenant = useTenant();
  const user = useAuthStore((state) => state.user);
  const {
    orders,
    counts,
    todayStats,
    isLoading,
    hasLoadedOrders,
    activeTab,
    soundEnabled,
    fetchOrders,
    fetchCounts,
    fetchTodayStats,
    acceptOrder,
    startPreparing,
    markReady,
    dispatchOrder,
    cancelOrder,
    updatePrepTime,
    setActiveTab,
    toggleSound,
    hydrateSoundSetting,
  } = useKitchenStore();

  const [acceptingOrder, setAcceptingOrder] = useState<KitchenOrder | null>(null);
  const [cancelOrderTarget, setCancelOrderTarget] = useState<KitchenOrder | null>(null);
  const [prepTimeTarget, setPrepTimeTarget] = useState<KitchenOrder | null>(null);
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);
  const [detailOrder, setDetailOrder] = useState<KitchenOrderDetail | null>(null);
  const [isDetailLoading, setIsDetailLoading] = useState(false);
  const [cancelReason, setCancelReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(() => getAudioUnlockState().blocked);
  const seenPendingIds = useRef<Set<string>>(new Set());
  const hasInitializedPending = useRef(false);

  const visibleColumns = useMemo(() => {
    if (activeTab === "ALL") return BOARD_COLUMNS;
    return BOARD_COLUMNS.filter((column) => column.status === activeTab);
  }, [activeTab]);

  const groupedOrders = useMemo(() => {
    return BOARD_COLUMNS.reduce<Record<OrderStatus, KitchenOrder[]>>((acc, column) => {
      acc[column.status] = orders
        .filter((order) => order.status === column.status)
        .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      return acc;
    }, {} as Record<OrderStatus, KitchenOrder[]>);
  }, [orders]);

  useEffect(() => {
    hydrateSoundSetting();
    return subscribeAudioUnlockState(() => {
      setAudioBlocked(getAudioUnlockState().blocked);
    });
  }, [hydrateSoundSetting]);

  useEffect(() => {
    let active = true;
    const mountedAtMs = Date.now();
    const initialStatus = activeTab === "ALL" ? undefined : activeTab;

    void fetchOrders(initialStatus).then(() => {
      if (!active) return;
      const currentOrders = useKitchenStore.getState().orders;
      const initialPending = currentOrders.filter((order) => order.status === "PENDING");
      initialPending.forEach((order) => {
        const createdMs = new Date(order.createdAt).getTime();
        const isBrandNewDuringMount = Number.isFinite(createdMs) && createdMs >= mountedAtMs - 2000;
        if (!isBrandNewDuringMount) {
          markOrderAlerted(order.id);
        } else if (useKitchenStore.getState().soundEnabled && !hasOrderBeenAlerted(order.id)) {
          notifyNewOrderAlert(order, "New kitchen order");
        }
      });
      seenPendingIds.current = new Set(initialPending.map((order) => order.id));
      hasInitializedPending.current = true;
    });
    fetchCounts();
    fetchTodayStats();

    const interval = setInterval(() => {
      fetchOrders(activeTab === "ALL" ? undefined : activeTab);
      fetchCounts();
    }, 6000);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [activeTab, fetchCounts, fetchOrders, fetchTodayStats]);

  useEffect(() => {
    return subscribeToOrderEvents(
      {
        tenantId: tenant.tenantId,
        restaurantId: user?.restaurantId || undefined,
        roles: user?.role ? [user.role] : ["KITCHEN_STAFF", "ADMIN", "SUPER_ADMIN"],
      },
      (event) => {
        if (!shouldHandleOrderEventForUser(event, { tenantId: tenant.tenantId, restaurantId: user?.restaurantId })) {
          return;
        }

        if (event.type === "order.created") {
          notifyOrderEvent(event, "New kitchen order");
        }

        if (
          [
            "order.created",
            "order.accepted",
            "order.preparing",
            "order.ready",
            "order.assigned",
            "order.assignment_rejected",
            "order.out_for_delivery",
            "order.delivered",
            "order.cancelled",
          ].includes(event.type)
        ) {
          fetchOrders(activeTab === "ALL" ? undefined : activeTab);
          fetchCounts();
          fetchTodayStats();
        }
      },
    );
  }, [activeTab, fetchCounts, fetchOrders, fetchTodayStats, tenant.tenantId, user]);

  useEffect(() => {
    if (!hasLoadedOrders || !hasInitializedPending.current) return;

    const pendingOrders = orders.filter((order) => order.status === "PENDING");
    const pendingIds = new Set(pendingOrders.map((order) => order.id));

    const newPendingOrders = pendingOrders.filter(
      (order) => !seenPendingIds.current.has(order.id) && !hasOrderBeenAlerted(order.id),
    );
    if (soundEnabled) {
      newPendingOrders.forEach((order) => {
        notifyNewOrderAlert(order, "New kitchen order");
      });
    } else {
      newPendingOrders.forEach((order) => markOrderAlerted(order.id));
    }

    seenPendingIds.current = pendingIds;
  }, [hasLoadedOrders, orders, soundEnabled]);

  useEffect(() => {
    if (!detailOrderId) return;

    let isActive = true;
    setIsDetailLoading(true);
    setDetailOrder(null);

    api
      .get<KitchenOrderDetailResponse>(`/kitchen/orders/${detailOrderId}`)
      .then((res) => {
        if (isActive) setDetailOrder(res.data);
      })
      .catch(() => {
        if (isActive) setDetailOrder(null);
      })
      .finally(() => {
        if (isActive) setIsDetailLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, [detailOrderId]);

  const refreshBoard = () => {
    fetchOrders(activeTab === "ALL" ? undefined : activeTab);
    fetchCounts();
    fetchTodayStats();
  };

  const runAction = async (action: () => Promise<void>) => {
    setIsSubmitting(true);
    try {
      await action();
      refreshBoard();
    } finally {
      setIsSubmitting(false);
    }
  };

  const confirmAccept = async (prepTimeMinutes: number) => {
    if (!acceptingOrder) return;
    await runAction(() => acceptOrder(acceptingOrder.id, prepTimeMinutes));
    setAcceptingOrder(null);
  };

  const confirmCancel = async () => {
    if (!cancelOrderTarget || cancelReason.trim().length < 5) return;
    await runAction(() => cancelOrder(cancelOrderTarget.id, cancelReason.trim()));
    setCancelOrderTarget(null);
    setCancelReason("");
  };

  const confirmPrepTime = async (minutes: number, reason: string) => {
    if (!prepTimeTarget) return;
    await runAction(() => updatePrepTime(prepTimeTarget.id, minutes, reason.trim() || undefined));
    setPrepTimeTarget(null);
  };

  const handleTestSound = async () => {
    await unlockNotificationSound({ replayMissed: false });
    await playOrderAlertSound({ force: true });
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header
        title="Kitchen Display"
        subtitle="Live order queue"
        actions={
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                void unlockNotificationSound({ replayMissed: false });
                toggleSound();
              }}
              className={`rounded-lg p-2 hover:bg-surface-light ${
                soundEnabled ? "text-primary" : "text-text-secondary"
              }`}
              title={soundEnabled ? "Mute alerts" : "Enable alerts"}
              aria-label={soundEnabled ? "Mute alerts" : "Enable alerts"}
            >
              {soundEnabled ? <Volume2 size={20} /> : <VolumeX size={20} />}
            </button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleTestSound}
              title="Test order alert sound"
            >
              <span className="sm:hidden">Test</span>
              <span className="hidden sm:inline">Test Sound</span>
            </Button>
            <Button variant="outline" size="sm" icon={<RefreshCw size={16} />} onClick={refreshBoard}>
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        }
      />

      <div className="p-4 sm:p-6">
        {audioBlocked && soundEnabled && (
          <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between rounded-xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
            <p className="font-medium text-text-primary">
              Browser blocked autoplay audio. Tap <strong>Enable Sound</strong> once so new orders ring automatically.
            </p>
            <Button size="sm" onClick={handleTestSound} className="shrink-0">
              Enable Sound
            </Button>
          </div>
        )}
        {todayStats && (
          <div className="mb-5 sm:mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard title="Today's Orders" value={todayStats.totalOrders} icon={<ShoppingBag size={20} />} />
            <StatCard title="Completed" value={todayStats.completedOrders} icon={<CheckCircle2 size={20} />} />
            <StatCard
              title="Revenue"
              value={`${tenant.locale.currencySymbol}${todayStats.totalRevenue.toLocaleString()}`}
              icon={<TrendingUp size={20} />}
            />
            <StatCard title="Avg Prep Time" value={`${todayStats.avgPrepTime} min`} icon={<Timer size={20} />} />
          </div>
        )}

        <div className="mb-5 flex items-center gap-2 overflow-x-auto pb-1">
          {STATUS_TABS.map((tab) => {
            const count = getTabCount(tab.value, counts);
            return (
              <button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                  activeTab === tab.value
                    ? "bg-primary text-white"
                    : "border border-border-light bg-surface-light text-text-secondary hover:text-text-primary"
                }`}
              >
                {tab.label}
                {count !== null && count > 0 && (
                  <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-xs">{count}</span>
                )}
              </button>
            );
          })}
        </div>

        {isLoading && orders.length === 0 ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-96 rounded-lg bg-border-light/40 animate-pulse" />
            ))}
          </div>
        ) : orders.length === 0 ? (
          <EmptyState icon={<ClipboardList size={48} />} title="No orders" description="New orders will appear here in real time" />
        ) : (
          <div className={`grid grid-cols-1 gap-4 ${visibleColumns.length > 1 ? "xl:grid-cols-4" : "xl:grid-cols-1"}`}>
            {visibleColumns.map((column) => (
              <KitchenColumn
                key={column.status}
                column={column}
                orders={groupedOrders[column.status] ?? []}
                currencySymbol={tenant.locale.currencySymbol}
                onAccept={setAcceptingOrder}
                onCancel={(order) => {
                  setCancelOrderTarget(order);
                  setCancelReason("");
                }}
                onPrepare={(order) => runAction(() => startPreparing(order.id))}
                onReady={(order) => runAction(() => markReady(order.id))}
                onDispatch={(order) => runAction(() => dispatchOrder(order.id))}
                onUpdatePrepTime={setPrepTimeTarget}
                onViewTimeline={(order) => setDetailOrderId(order.id)}
              />
            ))}
          </div>
        )}
      </div>

      <AcceptOrderModal
        order={acceptingOrder}
        isSubmitting={isSubmitting}
        onClose={() => setAcceptingOrder(null)}
        onConfirm={confirmAccept}
      />

      <CancelOrderModal
        order={cancelOrderTarget}
        reason={cancelReason}
        isSubmitting={isSubmitting}
        onReasonChange={setCancelReason}
        onClose={() => {
          setCancelOrderTarget(null);
          setCancelReason("");
        }}
        onConfirm={confirmCancel}
      />

      <PrepTimeModal
        order={prepTimeTarget}
        isSubmitting={isSubmitting}
        onClose={() => setPrepTimeTarget(null)}
        onConfirm={confirmPrepTime}
      />

      <OrderTimelineModal
        order={detailOrder}
        isLoading={isDetailLoading}
        currencySymbol={tenant.locale.currencySymbol}
        onClose={() => {
          setDetailOrderId(null);
          setDetailOrder(null);
        }}
      />
    </div>
  );
}

function KitchenColumn({
  column,
  orders,
  currencySymbol,
  onAccept,
  onCancel,
  onPrepare,
  onReady,
  onDispatch,
  onUpdatePrepTime,
  onViewTimeline,
}: {
  column: (typeof BOARD_COLUMNS)[number];
  orders: KitchenOrder[];
  currencySymbol: string;
  onAccept: (order: KitchenOrder) => void;
  onCancel: (order: KitchenOrder) => void;
  onPrepare: (order: KitchenOrder) => void;
  onReady: (order: KitchenOrder) => void;
  onDispatch: (order: KitchenOrder) => void;
  onUpdatePrepTime: (order: KitchenOrder) => void;
  onViewTimeline: (order: KitchenOrder) => void;
}) {
  return (
    <section className={`min-h-[200px] xl:min-h-[480px] rounded-lg border p-3 ${column.tone}`}>
      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-bold">
          {column.icon}
          <span>{column.title}</span>
        </div>
        <span className="rounded-full bg-surface-light px-2 py-0.5 text-xs font-bold text-text-secondary">
          {orders.length}
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="flex h-40 items-center justify-center rounded-lg border border-dashed border-border-light bg-surface-light/60 text-sm text-text-secondary">
          No {column.title.toLowerCase()} orders
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              currencySymbol={currencySymbol}
              onAccept={() => onAccept(order)}
              onCancel={() => onCancel(order)}
              onPrepare={() => onPrepare(order)}
              onReady={() => onReady(order)}
              onDispatch={() => onDispatch(order)}
              onUpdatePrepTime={() => onUpdatePrepTime(order)}
              onViewTimeline={() => onViewTimeline(order)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function OrderCard({
  order,
  currencySymbol,
  onAccept,
  onCancel,
  onPrepare,
  onReady,
  onDispatch,
  onUpdatePrepTime,
  onViewTimeline,
}: {
  order: KitchenOrder;
  currencySymbol: string;
  onAccept: () => void;
  onCancel: () => void;
  onPrepare: () => void;
  onReady: () => void;
  onDispatch: () => void;
  onUpdatePrepTime: () => void;
  onViewTimeline: () => void;
}) {
  const badge = statusBadge[order.status] || { label: order.status, variant: "primary" as const };
  const totalItems = order.totalQuantity ?? order.items.reduce((sum, item) => sum + item.quantity, 0);
  const createdAt = new Date(order.createdAt);
  const timeAgo = formatDistanceToNow(createdAt, { addSuffix: true });
  const ageMinutes = Math.max(0, Math.floor((Date.now() - createdAt.getTime()) / 60000));
  const isAging = order.status === "PENDING" && ageMinutes >= 5;

  return (
    <article className={`overflow-hidden rounded-lg border bg-surface-light ${isAging ? "border-warning shadow-sm" : "border-border-light"}`}>
      <div className="border-b border-border-light px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-black">#{order.orderNumber}</h3>
              <Badge variant={badge.variant}>{badge.label}</Badge>
            </div>
            <p className="mt-1 text-xs text-text-secondary">{format(createdAt, "HH:mm")} · {timeAgo}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-black">{currencySymbol}{order.total}</p>
            <p className="text-xs text-text-secondary">{totalItems} items</p>
          </div>
        </div>
      </div>

      <div className="max-h-56 space-y-2 overflow-y-auto px-4 py-3">
        {order.items.map((item) => (
          <div key={item.id} className="rounded-lg bg-bg-light/70 p-2">
            <div className="flex gap-2 text-sm">
              <span className="font-black text-primary">{item.quantity}x</span>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{item.name}</p>
                {item.customizations && item.customizations.length > 0 && (
                  <p className="truncate text-xs text-text-secondary">{item.customizations.join(", ")}</p>
                )}
                {item.notes && <p className="mt-1 text-xs font-semibold text-warning">{item.notes}</p>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {order.specialInstructions && (
        <div className="border-t border-border-light bg-warning/5 px-4 py-2">
          <p className="text-xs font-semibold text-warning">{order.specialInstructions}</p>
        </div>
      )}

      <div className="border-t border-border-light bg-bg-light/50 px-4 py-3">
        <div className="mb-3 space-y-1 text-xs text-text-secondary">
          <p>
            <span className="font-semibold text-text-primary">{order.customerName}</span>
            {order.customerPhone ? ` · ${order.customerPhone}` : ""}
          </p>
          <p className="uppercase">{order.orderType.replace(/_/g, " ")}</p>
          {typeof order.timeRemainingMinutes === "number" && (
            <p>{order.timeRemainingMinutes} min left</p>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={onViewTimeline} icon={<ClipboardList size={16} />}>
            Timeline
          </Button>
          <Link
            href={`/admin/kitchen/orders/${order.id}`}
            className="inline-flex h-9 items-center justify-center rounded-lg border border-border-light px-3 text-sm font-semibold text-text-primary hover:bg-surface-light"
          >
            Details
          </Link>
          {(order.status === "CONFIRMED" || order.status === "PREPARING") && (
            <Button size="sm" variant="outline" onClick={onUpdatePrepTime} icon={<Timer size={16} />}>
              ETA
            </Button>
          )}
          {order.status === "PENDING" && (
            <>
              <Button size="sm" className="flex-1" onClick={onAccept}>Accept</Button>
              <Button size="sm" variant="outline" onClick={onCancel}>
                <XCircle size={16} />
              </Button>
            </>
          )}
          {order.status === "CONFIRMED" && (
            <Button size="sm" className="flex-1" onClick={onPrepare} icon={<ChefHat size={16} />}>
              Start
            </Button>
          )}
          {order.status === "PREPARING" && (
            <Button size="sm" className="flex-1" onClick={onReady} icon={<CheckCircle2 size={16} />}>
              Ready
            </Button>
          )}
          {order.status === "READY" && order.orderType === "DELIVERY" && (
            <Button size="sm" className="flex-1" onClick={onDispatch}>
              Dispatch
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

function PrepTimeModal({
  order,
  isSubmitting,
  onClose,
  onConfirm,
}: {
  order: KitchenOrder | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (prepTimeMinutes: number, reason: string) => Promise<void>;
}) {
  const [selected, setSelected] = useState(30);
  const [reason, setReason] = useState("");

  useEffect(() => {
    if (!order) return;
    setSelected(order.estimatedPrepTime ?? 30);
    setReason("");
  }, [order]);

  return (
    <Modal isOpen={!!order} onClose={onClose} title="Update prep ETA" size="sm">
      <div className="space-y-4">
        <div>
          <p className="text-sm text-text-secondary">
            Adjust the customer-facing ETA for #{order?.orderNumber}. Add a short reason if the kitchen is delayed.
          </p>
          <div className="mt-3 grid grid-cols-3 sm:grid-cols-5 gap-2">
            {ETA_TIMES.map((minutes) => (
              <button
                key={minutes}
                type="button"
                onClick={() => setSelected(minutes)}
                className={`rounded-lg border px-2 py-2 text-sm font-bold ${
                  selected === minutes
                    ? "border-primary bg-primary text-white"
                    : "border-border-light bg-surface-light text-text-primary"
                }`}
              >
                {minutes}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {ETA_REASONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setReason(item)}
              className="rounded-lg border border-border-light px-3 py-2 text-xs font-semibold text-text-secondary hover:border-primary hover:text-primary"
            >
              {item}
            </button>
          ))}
        </div>

        <textarea
          value={reason}
          onChange={(event) => setReason(event.target.value.slice(0, 160))}
          rows={3}
          className="w-full resize-none rounded-lg border border-border-light bg-surface-light px-3 py-2 text-sm outline-none focus:border-primary"
          placeholder="Reason, optional"
        />

        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={() => onConfirm(selected, reason)} isLoading={isSubmitting}>
            Update ETA
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function OrderTimelineModal({
  order,
  isLoading,
  currencySymbol,
  onClose,
}: {
  order: KitchenOrderDetail | null;
  isLoading: boolean;
  currencySymbol: string;
  onClose: () => void;
}) {
  const isOpen = isLoading || !!order;
  const badge = order ? statusBadge[order.status] || { label: order.status, variant: "primary" as const } : null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={order ? `Order #${order.orderNumber}` : "Order timeline"} size="xl">
      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="h-16 rounded-lg bg-border-light/40 animate-pulse" />
          ))}
        </div>
      ) : order ? (
        <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-4">
            <div className="rounded-lg border border-border-light bg-surface-light p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="mb-2">{badge && <Badge variant={badge.variant}>{badge.label}</Badge>}</div>
                  <p className="text-sm font-semibold">{order.customerName}</p>
                  {order.customerPhone && <p className="text-xs text-text-secondary">{order.customerPhone}</p>}
                </div>
                <div className="text-right">
                  <p className="text-lg font-black">{currencySymbol}{order.total}</p>
                  <p className="text-xs uppercase text-text-secondary">{order.orderType.replace(/_/g, " ")}</p>
                </div>
              </div>
              {typeof order.timeRemainingMinutes === "number" && (
                <p className="mt-3 rounded-lg bg-primary/10 px-3 py-2 text-sm font-semibold text-primary">
                  {order.timeRemainingMinutes} min remaining
                </p>
              )}
              {order.address && (
                <p className="mt-3 text-xs text-text-secondary">
                  {[order.address.line1, order.address.line2, order.address.city, order.address.pincode].filter(Boolean).join(", ")}
                </p>
              )}
            </div>

            <div className="rounded-lg border border-border-light bg-surface-light">
              <div className="border-b border-border-light px-4 py-3">
                <h3 className="text-sm font-bold">Timeline</h3>
              </div>
              <div className="divide-y divide-border-light">
                {order.statusHistory && order.statusHistory.length > 0 ? (
                  order.statusHistory.map((entry) => (
                    <div key={entry.id} className="px-4 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-semibold">{entry.status.replace(/_/g, " ")}</span>
                        <span className="text-xs text-text-secondary">
                          {format(new Date(entry.createdAt), "dd MMM, hh:mm a")}
                        </span>
                      </div>
                      {entry.note && <p className="mt-1 text-xs text-text-secondary">{entry.note}</p>}
                    </div>
                  ))
                ) : (
                  <p className="px-4 py-6 text-sm text-text-secondary">No status updates yet.</p>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-border-light bg-surface-light">
              <div className="border-b border-border-light px-4 py-3">
                <h3 className="text-sm font-bold">Items</h3>
              </div>
              <div className="max-h-80 divide-y divide-border-light overflow-y-auto">
                {order.items.map((item) => (
                  <div key={item.id} className="px-4 py-3">
                    <div className="flex gap-3">
                      <span className="font-black text-primary">{item.quantity}x</span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold">{item.name}</p>
                        {item.customizations && item.customizations.length > 0 && (
                          <p className="text-xs text-text-secondary">{item.customizations.join(", ")}</p>
                        )}
                        {item.notes && <p className="mt-1 text-xs font-semibold text-warning">{item.notes}</p>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {order.specialInstructions && (
              <div className="rounded-lg border border-warning/30 bg-warning/5 p-4 text-sm font-semibold text-warning">
                {order.specialInstructions}
              </div>
            )}
          </div>
        </div>
      ) : null}
    </Modal>
  );
}

function AcceptOrderModal({
  order,
  isSubmitting,
  onClose,
  onConfirm,
}: {
  order: KitchenOrder | null;
  isSubmitting: boolean;
  onClose: () => void;
  onConfirm: (prepTimeMinutes: number) => Promise<void>;
}) {
  const [selected, setSelected] = useState(20);

  useEffect(() => {
    if (order) setSelected(order.estimatedPrepTime ?? 20);
  }, [order]);

  return (
    <Modal isOpen={!!order} onClose={onClose} title="Accept order" size="sm">
      <div className="space-y-4">
        <div>
          <p className="text-sm text-text-secondary">Choose prep time for #{order?.orderNumber}</p>
          <div className="mt-3 grid grid-cols-4 gap-2">
            {PREP_TIMES.map((minutes) => (
              <button
                key={minutes}
                type="button"
                onClick={() => setSelected(minutes)}
                className={`rounded-lg border px-3 py-2 text-sm font-bold ${
                  selected === minutes
                    ? "border-primary bg-primary text-white"
                    : "border-border-light bg-surface-light text-text-primary"
                }`}
              >
                {minutes}
              </button>
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button onClick={() => onConfirm(selected)} isLoading={isSubmitting}>Accept</Button>
        </div>
      </div>
    </Modal>
  );
}

function CancelOrderModal({
  order,
  reason,
  isSubmitting,
  onReasonChange,
  onClose,
  onConfirm,
}: {
  order: KitchenOrder | null;
  reason: string;
  isSubmitting: boolean;
  onReasonChange: (reason: string) => void;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  return (
    <Modal isOpen={!!order} onClose={onClose} title="Reject or cancel order" size="sm">
      <div className="space-y-4">
        <p className="text-sm text-text-secondary">
          Give a clear reason. This is visible in order history and helps support handle the customer.
        </p>
        <div className="flex flex-wrap gap-2">
          {CANCEL_REASONS.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => onReasonChange(item)}
              className="rounded-lg border border-border-light px-3 py-2 text-xs font-semibold text-text-secondary hover:border-primary hover:text-primary"
            >
              {item}
            </button>
          ))}
        </div>
        <textarea
          value={reason}
          onChange={(event) => onReasonChange(event.target.value)}
          rows={3}
          className="w-full resize-none rounded-lg border border-border-light bg-surface-light px-3 py-2 text-sm outline-none focus:border-primary"
          placeholder="Reason for rejection"
        />
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>Close</Button>
          <Button variant="danger" onClick={onConfirm} disabled={reason.trim().length < 5} isLoading={isSubmitting}>
            Cancel order
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function getTabCount(
  value: OrderStatus | "ALL",
  counts: { pending: number; confirmed: number; preparing: number; ready: number; total: number },
) {
  switch (value) {
    case "PENDING":
      return counts.pending;
    case "CONFIRMED":
      return counts.confirmed;
    case "PREPARING":
      return counts.preparing;
    case "READY":
      return counts.ready;
    default:
      return counts.total;
  }
}
