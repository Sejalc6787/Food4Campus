"use client";

import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Link2,
  MapPin,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import {
  CAMPUS_HUBS,
  PROTOTYPE_DEMO_RESTAURANTS,
  type CampusMenuItem,
} from "@/lib/campus/campus-data";

interface GroupMember {
  id: string;
  name: string;
  role: "Host" | "Friend";
  items: { item: CampusMenuItem; qty: number }[];
}

export default function CampusGroupOrderPage() {
  const [campusId, setCampusId] = useState(CAMPUS_HUBS[0].id);
  const campus = useMemo(
    () => CAMPUS_HUBS.find((c) => c.id === campusId) ?? CAMPUS_HUBS[0],
    [campusId]
  );
  const [pickupPoint, setPickupPoint] = useState(CAMPUS_HUBS[0].pickupPoints[0]);
  const [restaurantId, setRestaurantId] = useState(PROTOTYPE_DEMO_RESTAURANTS[0].id);
  const restaurant = useMemo(
    () =>
      PROTOTYPE_DEMO_RESTAURANTS.find((r) => r.id === restaurantId) ??
      PROTOTYPE_DEMO_RESTAURANTS[0],
    [restaurantId]
  );

  const [inviteCode] = useState("F4C-HOSTEL4-82");
  const [copied, setCopied] = useState(false);

  const [members, setMembers] = useState<GroupMember[]>([
    {
      id: "m-host",
      name: "You (Host)",
      role: "Host",
      items: [{ item: PROTOTYPE_DEMO_RESTAURANTS[0].menu[0], qty: 1 }],
    },
    {
      id: "m-1",
      name: "Aarav (Room 204)",
      role: "Friend",
      items: [{ item: PROTOTYPE_DEMO_RESTAURANTS[0].menu[1], qty: 1 }],
    },
  ]);
  const [activeMemberId, setActiveMemberId] = useState("m-host");
  const [newFriendName, setNewFriendName] = useState("");
  const [groupCoupon, setGroupCoupon] = useState(true);
  const [orderPlacedId, setOrderPlacedId] = useState<string | null>(null);

  const inviteUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/campus/group-order?code=${inviteCode}`
      : `https://food4campus.app/campus/group-order?code=${inviteCode}`;

  const copyInvite = async () => {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
    }
  };

  const addFriend = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newFriendName.trim();
    if (!name) return;
    const id = `m-${Date.now()}`;
    setMembers((prev) => [...prev, { id, name, role: "Friend", items: [] }]);
    setActiveMemberId(id);
    setNewFriendName("");
  };

  const addItemForActiveMember = (item: CampusMenuItem) => {
    setMembers((prev) =>
      prev.map((m) => {
        if (m.id !== activeMemberId) return m;
        const idx = m.items.findIndex((x) => x.item.id === item.id);
        if (idx >= 0) {
          const next = [...m.items];
          next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
          return { ...m, items: next };
        }
        return { ...m, items: [...m.items, { item, qty: 1 }] };
      })
    );
  };

  const removeItemForMember = (memberId: string, itemId: string) => {
    setMembers((prev) =>
      prev.map((m) =>
        m.id === memberId
          ? { ...m, items: m.items.filter((x) => x.item.id !== itemId) }
          : m
      )
    );
  };

  const memberTotals = members.map((m) => ({
    ...m,
    subtotal: m.items.reduce((s, x) => s + x.item.price * x.qty, 0),
  }));

  const combinedSubtotal = memberTotals.reduce((s, m) => s + m.subtotal, 0);
  const activeCount = Math.max(1, memberTotals.filter((m) => m.subtotal > 0).length);
  const sharedDeliveryFee = combinedSubtotal > 0 ? 20 : 0;
  const perMemberDelivery = Math.ceil(sharedDeliveryFee / activeCount);
  const groupDiscount = groupCoupon && combinedSubtotal >= 200 ? 30 : 0;
  const combinedTotal = Math.max(0, combinedSubtotal + sharedDeliveryFee - groupDiscount);

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="rounded-3xl bg-gradient-to-r from-[#101B4D] to-[#1645D8] p-6 text-white sm:p-8">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-[#FFD2B8]">
              <Users size={13} /> Campus Group Ordering (Prototype)
            </span>
            <h1 className="text-2xl font-extrabold sm:text-3xl">
              Order Together. Split Delivery Automatically.
            </h1>
            <p className="text-sm text-white/85">
              Start a shared hostel or study-group cart, invite friends with one link, and batch
              everyone&apos;s meal into a single campus-gate drop.
            </p>
          </div>

          <div className="rounded-2xl bg-white/95 p-4 text-[#101B4D] shadow-lg w-full max-w-md">
            <p className="text-xs font-bold uppercase tracking-wider text-[#1645D8] mb-1">
              Shareable Group Invite
            </p>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#DCE2F7] bg-[#F4F6FF] px-3 py-2">
              <span className="truncate text-xs font-mono font-bold text-[#101B4D]">
                Code: {inviteCode}
              </span>
              <button
                type="button"
                onClick={copyInvite}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1645D8] px-2.5 py-1 text-xs font-semibold text-white"
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                {copied ? "Copied" : "Copy Link"}
              </button>
            </div>
            <p className="mt-2 flex items-center gap-1 text-[11px] text-[#5B6485]">
              <Link2 size={12} /> Friends open the link to add items to this shared cart.
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Left: Group Setup + Member Item Picker */}
        <div className="space-y-6 lg:col-span-2">
          <div className="grid gap-4 rounded-2xl border border-[#DCE2F7] bg-white p-5 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-[#5B6485] mb-1">Campus</label>
              <select
                value={campusId}
                onChange={(e) => {
                  const next = CAMPUS_HUBS.find((c) => c.id === e.target.value) ?? CAMPUS_HUBS[0];
                  setCampusId(next.id);
                  setPickupPoint(next.pickupPoints[0]);
                }}
                className="h-10 w-full rounded-xl border border-[#DCE2F7] px-3 text-xs font-semibold"
              >
                {CAMPUS_HUBS.map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.shortName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B6485] mb-1">
                Campus Pickup Hub
              </label>
              <select
                value={pickupPoint}
                onChange={(e) => setPickupPoint(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#DCE2F7] px-3 text-xs font-semibold"
              >
                {campus.pickupPoints.map((pt) => (
                  <option key={pt} value={pt}>
                    {pt}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5B6485] mb-1">
                Group Restaurant
              </label>
              <select
                value={restaurantId}
                onChange={(e) => setRestaurantId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#DCE2F7] px-3 text-xs font-semibold"
              >
                {PROTOTYPE_DEMO_RESTAURANTS.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Friends / Participants */}
          <div className="rounded-2xl border border-[#DCE2F7] bg-white p-5 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-[#101B4D]">
                  1. Select Member Adding Items
                </h2>
                <p className="text-xs text-[#5B6485]">
                  Switch between group members to simulate friends adding their own meals.
                </p>
              </div>
              <form onSubmit={addFriend} className="flex gap-2">
                <input
                  type="text"
                  value={newFriendName}
                  onChange={(e) => setNewFriendName(e.target.value)}
                  placeholder="Friend name (e.g. Priya)"
                  className="h-9 rounded-xl border border-[#DCE2F7] px-3 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-xl bg-[#1645D8] px-3 text-xs font-semibold text-white"
                >
                  <Users size={14} /> Join
                </button>
              </form>
            </div>

            <div className="flex flex-wrap gap-2">
              {members.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setActiveMemberId(m.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                    activeMemberId === m.id
                      ? "bg-[#1645D8] text-white"
                      : "bg-[#F4F6FF] text-[#101B4D] hover:bg-[#E6ECFF]"
                  }`}
                >
                  {m.name} ({m.items.reduce((s, x) => s + x.qty, 0)})
                </button>
              ))}
            </div>
          </div>

          {/* Menu to add for active member */}
          <div className="rounded-2xl border border-[#DCE2F7] bg-white p-5 space-y-4">
            <h2 className="text-base font-bold text-[#101B4D]">
              2. Add Items from {restaurant.name}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {restaurant.menu.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E6ECFF] bg-[#F4F6FF]/40 p-3.5"
                >
                  <div>
                    <p className="text-sm font-bold text-[#101B4D]">{item.name}</p>
                    <p className="text-xs text-[#5B6485]">{item.description}</p>
                    <p className="mt-1 text-xs font-extrabold text-[#1645D8]">₹{item.price}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addItemForActiveMember(item)}
                    className="shrink-0 inline-flex items-center gap-1 rounded-xl bg-[#1645D8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#101B4D]"
                  >
                    <Plus size={13} /> Add
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Combined Split-Bill Group Cart */}
        <aside className="rounded-2xl border border-[#DCE2F7] bg-white p-5 shadow-xs h-fit space-y-5">
          <div>
            <h2 className="text-base font-bold text-[#101B4D]">Combined Group Cart</h2>
            <p className="mt-0.5 flex items-center gap-1 text-xs text-[#5B6485]">
              <MapPin size={12} className="text-[#1645D8]" /> {campus.shortName} • {pickupPoint}
            </p>
          </div>

          <div className="space-y-3">
            {memberTotals.map((m) => (
              <div
                key={m.id}
                className="rounded-xl border border-[#E6ECFF] bg-[#F4F6FF]/50 p-3 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs font-bold text-[#101B4D]">
                  <span>{m.name}</span>
                  <span>
                    ₹{m.subtotal}
                    {m.subtotal > 0 ? ` (+₹${perMemberDelivery} del.)` : ""}
                  </span>
                </div>
                {m.items.length === 0 ? (
                  <p className="text-[11px] text-[#8A94B2]">No items added yet</p>
                ) : (
                  m.items.map(({ item, qty }) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between text-xs text-[#5B6485]"
                    >
                      <span>
                        {qty}× {item.name}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeItemForMember(m.id, item.id)}
                        className="text-red-500 hover:text-red-700"
                        aria-label="Remove item"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            ))}
          </div>

          <label className="flex items-center justify-between rounded-xl border border-dashed border-[#FF8A3D] bg-[#FFD2B8]/25 px-3 py-2 text-xs font-semibold text-[#101B4D] cursor-pointer">
            <span>Group Batch Offer: GROUP30 (₹30 off ≥ ₹200)</span>
            <input
              type="checkbox"
              checked={groupCoupon}
              onChange={(e) => setGroupCoupon(e.target.checked)}
              className="accent-[#1645D8]"
            />
          </label>

          <div className="space-y-1 border-t border-[#EAEEF9] pt-3 text-xs text-[#5B6485]">
            <div className="flex justify-between">
              <span>Combined Food Subtotal</span>
              <span>₹{combinedSubtotal}</span>
            </div>
            <div className="flex justify-between">
              <span>Shared Delivery Fee ({activeCount} members)</span>
              <span>
                ₹{sharedDeliveryFee} (₹{perMemberDelivery}/person)
              </span>
            </div>
            {groupDiscount > 0 && (
              <div className="flex justify-between font-semibold text-green-700">
                <span>Group Batch Savings (Demo)</span>
                <span>-₹{groupDiscount}</span>
              </div>
            )}
            <div className="flex justify-between pt-1 text-sm font-extrabold text-[#101B4D]">
              <span>Group Total</span>
              <span>₹{combinedTotal}</span>
            </div>
          </div>

          {orderPlacedId ? (
            <div className="rounded-xl bg-green-50 border border-green-200 p-3.5 text-xs text-green-800 space-y-2">
              <p className="font-bold flex items-center gap-1.5">
                <CheckCircle2 size={15} /> Prototype Group Order #{orderPlacedId} Confirmed
              </p>
              <p>
                Batched for single drop at <strong>{pickupPoint}</strong>. Individual split links
                ready.
              </p>
              <button
                type="button"
                onClick={() => setOrderPlacedId(null)}
                className="w-full rounded-lg bg-white border border-green-300 py-1.5 text-xs font-bold text-green-900 hover:bg-green-100"
              >
                Reset Group Demo
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={combinedSubtotal === 0}
              onClick={() => setOrderPlacedId(`GRP-${Math.floor(1000 + Math.random() * 9000)}`)}
              className="w-full rounded-xl bg-[#1645D8] py-3 text-sm font-bold text-white hover:bg-[#101B4D] disabled:opacity-50"
            >
              Checkout Combined Group Order (Demo)
            </button>
          )}
        </aside>
      </div>
    </div>
  );
}
