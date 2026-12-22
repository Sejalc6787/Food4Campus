"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  Lightbulb,
  MapPin,
  Navigation,
  Plus,
  ShoppingBag,
  Star,
  Store,
  Tag,
  Users,
  X,
} from "lucide-react";
import { getApiBaseUrl } from "@/lib/api/client";
import {
  CAMPUS_HUBS,
  PROTOTYPE_DEMO_RESTAURANTS,
  recommendCampusMeals,
  type CampusMenuItem,
  type CampusRestaurant,
} from "@/lib/campus/campus-data";

type BudgetFilter = "all" | "under99" | "under149" | "group" | "veg";
type OrderStage = "CONFIRMED" | "PREPARING" | "AT_CAMPUS_GATE" | "DELIVERED";

interface CartLine {
  item: CampusMenuItem;
  qty: number;
}

export default function CampusExplorePage() {
  const [selectedCampusId, setSelectedCampusId] = useState(CAMPUS_HUBS[0].id);
  const selectedCampus = useMemo(
    () => CAMPUS_HUBS.find((c) => c.id === selectedCampusId) ?? CAMPUS_HUBS[0],
    [selectedCampusId]
  );
  const [pickupPoint, setPickupPoint] = useState(CAMPUS_HUBS[0].pickupPoints[0]);
  const [deliveryInstructions, setDeliveryInstructions] = useState(
    "Call on arrival near hostel security desk."
  );

  const [restaurants, setRestaurants] = useState<CampusRestaurant[]>(PROTOTYPE_DEMO_RESTAURANTS);
  const [dataSource, setDataSource] = useState<"checking" | "live" | "demo">("checking");
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>(
    PROTOTYPE_DEMO_RESTAURANTS[0].id
  );
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Simulated AI Meal Finder
  const [aiBudget, setAiBudget] = useState(140);
  const [aiDiet, setAiDiet] = useState<"all" | "veg" | "non-veg">("all");
  const [aiOccasion, setAiOccasion] = useState<"solo" | "group" | "late-night">("solo");

  // Cart & Demo Checkout / Tracker
  const [cart, setCart] = useState<CartLine[]>([]);
  const [couponApplied, setCouponApplied] = useState(false);
  const [activeOrder, setActiveOrder] = useState<{
    id: string;
    total: number;
    pickupPoint: string;
    stage: OrderStage;
    rating?: number;
    feedback?: string;
  } | null>(null);
  const [ratingInput, setRatingInput] = useState(5);
  const [feedbackInput, setFeedbackInput] = useState("");

  useEffect(() => {
    setPickupPoint(selectedCampus.pickupPoints[0]);
  }, [selectedCampus]);

  useEffect(() => {
    let active = true;
    async function loadRestaurants() {
      try {
        const res = await fetch(`${getApiBaseUrl()}/restaurants?limit=10`, {
          headers: { "x-tenant-id": "dharfar" },
        });
        const json = await res.json();
        const rows = Array.isArray(json?.data) ? json.data : [];
        if (active && rows.length > 0) {
          const mapped: CampusRestaurant[] = rows.map((r: any) => ({
            id: r.id,
            name: r.name,
            cuisine: Array.isArray(r.cuisines) ? r.cuisines.join(" • ") : "Campus Partner",
            rating: Number(r.rating || 4.3),
            deliveryTimeMins: Number(r.estimatedDeliveryMins || 25),
            distanceLabel: "Live backend outlet",
            minOrder: Number(r.minOrderAmount || 79),
            avgForOne: 120,
            campusTag: "Live API Outlet",
            isOpen: r.isOpen !== false,
            isPrototypeDemo: false,
            menu: Array.isArray(r.menuItems) && r.menuItems.length > 0
              ? r.menuItems.map((m: any) => ({
                  id: m.id,
                  restaurantId: r.id,
                  restaurantName: r.name,
                  name: m.name,
                  description: m.description || "Freshly prepared campus meal",
                  price: Number(m.price || 99),
                  category: Number(m.price) <= 99 ? "Under ₹99" : "Campus Meals",
                  isVeg: m.isVeg !== false,
                  isBudgetPick: Number(m.price) <= 149,
                  isGroupFriendly: false,
                  prepTimeMins: 15,
                  tags: ["live"],
                }))
              : PROTOTYPE_DEMO_RESTAURANTS[0].menu,
          }));
          setRestaurants(mapped);
          setSelectedRestaurantId(mapped[0].id);
          setDataSource("live");
          return;
        }
      } catch {
        // Fallback to clearly labeled prototype demo data
      }
      if (active) {
        setRestaurants(PROTOTYPE_DEMO_RESTAURANTS);
        setDataSource("demo");
      }
    }
    loadRestaurants();
    return () => {
      active = false;
    };
  }, []);

  const filteredMenuItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return restaurants.flatMap((r) =>
      r.menu.filter((item) => {
        if (budgetFilter === "under99" && item.price > 99) return false;
        if (budgetFilter === "under149" && item.price > 149) return false;
        if (budgetFilter === "group" && !item.isGroupFriendly) return false;
        if (budgetFilter === "veg" && !item.isVeg) return false;
        if (q) {
          return (
            item.name.toLowerCase().includes(q) ||
            item.restaurantName.toLowerCase().includes(q) ||
            item.description.toLowerCase().includes(q)
          );
        }
        return true;
      })
    );
  }, [restaurants, budgetFilter, searchQuery]);

  const activeRestaurant = useMemo(
    () => restaurants.find((r) => r.id === selectedRestaurantId) ?? restaurants[0],
    [restaurants, selectedRestaurantId]
  );

  const aiPicks = useMemo(
    () =>
      recommendCampusMeals(restaurants, {
        budget: aiBudget,
        diet: aiDiet,
        occasion: aiOccasion,
      }),
    [restaurants, aiBudget, aiDiet, aiOccasion]
  );

  const addToCart = (item: CampusMenuItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.item.id === item.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + 1 };
        return next;
      }
      return [...prev, { item, qty: 1 }];
    });
  };

  const updateQty = (itemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) => (c.item.id === itemId ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0)
    );
  };

  const subtotal = cart.reduce((sum, c) => sum + c.item.price * c.qty, 0);
  const deliveryFee = subtotal > 0 ? 15 : 0;
  const discount = couponApplied && subtotal >= 99 ? 20 : 0;
  const total = Math.max(0, subtotal + deliveryFee - discount);

  const placeDemoOrder = () => {
    if (cart.length === 0) return;
    setActiveOrder({
      id: `F4C-${Math.floor(100000 + Math.random() * 900000)}`,
      total,
      pickupPoint,
      stage: "CONFIRMED",
    });
    setCart([]);
  };

  const advanceStage = () => {
    if (!activeOrder) return;
    const order: OrderStage[] = ["CONFIRMED", "PREPARING", "AT_CAMPUS_GATE", "DELIVERED"];
    const nextIdx = Math.min(order.length - 1, order.indexOf(activeOrder.stage) + 1);
    setActiveOrder({ ...activeOrder, stage: order[nextIdx] });
  };

  return (
    <div className="space-y-8">
      {/* Hero & Campus Context Bar */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#101B4D] via-[#1645D8] to-[#1E52E8] p-6 text-white shadow-lg sm:p-9">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3.5 py-1 text-xs font-semibold text-[#FFD2B8]">
              <span>The Campus Food Experience Platform</span>
              <span>•</span>
              <span>Complementary Swiggy Campus Layer</span>
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              One Campus. Every Craving. Smarter Food Experiences.
            </h1>
            <p className="text-sm leading-relaxed text-white/85 sm:text-base">
              Built for India&apos;s college students: discover pocket-friendly meals under ₹99,
              split hostel group orders with zero friction, and coordinate smart campus-gate
              pickup points.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                href="/campus/group-order"
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF8A3D] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#f27b2d]"
              >
                <Users size={16} />
                Start Campus Group Order
              </Link>
              <Link
                href="/campus/research"
                className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/25"
              >
                Take Student Survey
              </Link>
            </div>
          </div>

          {/* Campus Selector Card */}
          <div className="w-full max-w-md rounded-2xl bg-white/95 p-5 text-[#101B4D] shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1645D8]">
                <MapPin size={14} /> Active Campus Hub
              </span>
              <span className="rounded-full bg-[#F4F6FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#5B6485]">
                {dataSource === "live" ? "Live Backend API" : "Prototype Demo Data"}
              </span>
            </div>

            <label className="block text-xs font-semibold text-[#5B6485] mb-1">
              Select Your Campus
            </label>
            <select
              value={selectedCampusId}
              onChange={(e) => setSelectedCampusId(e.target.value)}
              className="mb-3 h-10 w-full rounded-xl border border-[#DCE2F7] bg-white px-3 text-sm font-semibold text-[#101B4D] focus:border-[#1645D8] focus:outline-none"
            >
              {CAMPUS_HUBS.map((hub) => (
                <option key={hub.id} value={hub.id}>
                  {hub.name} ({hub.city})
                </option>
              ))}
            </select>

            <label className="block text-xs font-semibold text-[#5B6485] mb-1">
              Smart Campus Pickup Point
            </label>
            <select
              value={pickupPoint}
              onChange={(e) => setPickupPoint(e.target.value)}
              className="mb-2 h-10 w-full rounded-xl border border-[#DCE2F7] bg-white px-3 text-sm text-[#101B4D] focus:border-[#1645D8] focus:outline-none"
            >
              {selectedCampus.pickupPoints.map((pt) => (
                <option key={pt} value={pt}>
                  {pt}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-[#5B6485]">{selectedCampus.activeOutletsNote}</p>
          </div>
        </div>
      </section>

      {/* Main Grid: Discovery + AI + Cart/Tracker */}
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-8 lg:col-span-2">
          {/* Student Affordability & Search */}
          <section className="rounded-2xl border border-[#DCE2F7] bg-white p-5 shadow-xs">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-[#101B4D]">
                  Student Affordability &amp; Campus Discovery
                </h2>
                <p className="text-xs text-[#5B6485]">
                  Filter meals by student budget, hostel sharing, or dietary preference.
                </p>
              </div>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dosa, rajma bowl, maggi..."
                className="h-10 w-full rounded-xl border border-[#DCE2F7] bg-[#F4F6FF]/60 px-3.5 text-sm text-[#101B4D] placeholder:text-[#7C85A3] focus:border-[#1645D8] focus:outline-none sm:w-64"
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {[
                { key: "all", label: "All Campus Meals" },
                { key: "under99", label: "Under ₹99" },
                { key: "under149", label: "Under ₹149" },
                { key: "group", label: "Group Combos" },
                { key: "veg", label: "Pure Veg" },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setBudgetFilter(tab.key as BudgetFilter)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors ${
                    budgetFilter === tab.key
                      ? "bg-[#1645D8] text-white"
                      : "bg-[#F4F6FF] text-[#101B4D] hover:bg-[#E6ECFF]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {filteredMenuItems.length === 0 ? (
                <div className="sm:col-span-2 rounded-2xl border border-dashed border-[#DCE2F7] bg-[#F4F6FF]/50 p-6 text-center space-y-2">
                  <p className="text-sm font-bold text-[#101B4D]">No meals match your current filter</p>
                  <button
                    type="button"
                    onClick={() => {
                      setBudgetFilter("all");
                      setSearchQuery("");
                    }}
                    className="rounded-xl bg-[#1645D8] px-3.5 py-1.5 text-xs font-semibold text-white"
                  >
                    Reset Filters
                  </button>
                </div>
              ) : (
                filteredMenuItems.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-[#E6ECFF] bg-[#F4F6FF]/45 p-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#5B6485]">
                        <span
                          className={`h-2.5 w-2.5 rounded-xs border ${
                            item.isVeg
                              ? "border-green-600 bg-green-600"
                              : "border-red-600 bg-red-600"
                          }`}
                        />
                        {item.restaurantName}
                      </span>
                      {item.isBudgetPick && (
                        <span className="rounded-full bg-[#FFD2B8]/70 px-2 py-0.5 text-[10px] font-bold text-[#101B4D]">
                          Student Value
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1.5 font-bold text-[#101B4D]">{item.name}</h3>
                    <p className="mt-1 text-xs text-[#5B6485]">{item.description}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-baseline gap-2">
                      <span className="text-base font-extrabold text-[#101B4D]">
                        ₹{item.price}
                      </span>
                      {item.originalPrice && (
                        <span className="text-xs text-[#8A94B2] line-through">
                          ₹{item.originalPrice}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => addToCart(item)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#1645D8] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#101B4D]"
                    >
                      <Plus size={14} /> Add
                    </button>
                  </div>
                </div>
              ))
              )}
            </div>
          </section>

          {/* Simulated AI Meal Finder */}
          <section className="rounded-2xl border border-[#DCE2F7] bg-white p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FF8A3D]/15 text-[#FF8A3D]">
                  <Lightbulb size={17} />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#101B4D]">
                    AI Campus Meal Finder
                  </h2>
                  <p className="text-xs text-[#5B6485]">
                    Simulated prototype recommender — matches student budget, diet &amp; occasion.
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#F4F6FF] px-3 py-1 text-[11px] font-semibold text-[#5B6485]">
                Simulated Prototype
              </span>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-semibold text-[#5B6485] mb-1">
                  Max Budget: ₹{aiBudget}
                </label>
                <input
                  type="range"
                  min={75}
                  max={400}
                  step={15}
                  value={aiBudget}
                  onChange={(e) => setAiBudget(Number(e.target.value))}
                  className="w-full accent-[#1645D8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5B6485] mb-1">
                  Dietary Preference
                </label>
                <select
                  value={aiDiet}
                  onChange={(e) => setAiDiet(e.target.value as "all" | "veg" | "non-veg")}
                  className="h-9 w-full rounded-xl border border-[#DCE2F7] px-3 text-xs font-semibold text-[#101B4D]"
                >
                  <option value="all">All Options</option>
                  <option value="veg">Veg Only</option>
                  <option value="non-veg">Non-Veg Only</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#5B6485] mb-1">
                  Campus Occasion
                </label>
                <select
                  value={aiOccasion}
                  onChange={(e) =>
                    setAiOccasion(e.target.value as "solo" | "group" | "late-night")
                  }
                  className="h-9 w-full rounded-xl border border-[#DCE2F7] px-3 text-xs font-semibold text-[#101B4D]"
                >
                  <option value="solo">Quick Solo Meal</option>
                  <option value="group">Hostel Group Study</option>
                  <option value="late-night">Late-Night Craving</option>
                </select>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {aiPicks.map(({ item, reason }) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#DCE2F7] p-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#101B4D]">{item.name}</p>
                    <p className="text-[11px] text-[#1645D8]">{reason}</p>
                    <p className="text-xs font-semibold text-[#5B6485] mt-0.5">₹{item.price}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => addToCart(item)}
                    className="shrink-0 rounded-lg bg-[#F4F6FF] px-3 py-1.5 text-xs font-bold text-[#1645D8] hover:bg-[#1645D8] hover:text-white"
                  >
                    + Add
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Campus Outlets Overview */}
          <section className="rounded-2xl border border-[#DCE2F7] bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-[#101B4D] mb-4">
              Campus Partner Outlets ({selectedCampus.shortName})
            </h2>
            <div className="grid gap-4 sm:grid-cols-3">
              {restaurants.map((rest) => (
                <button
                  key={rest.id}
                  type="button"
                  onClick={() => setSelectedRestaurantId(rest.id)}
                  className={`rounded-2xl border p-4 text-left transition-all ${
                    activeRestaurant?.id === rest.id
                      ? "border-[#1645D8] bg-[#F4F6FF]"
                      : "border-[#E6ECFF] hover:border-[#1645D8]/40"
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-bold text-[#1645D8]">
                    <span className="inline-flex items-center gap-1">
                      <Store size={13} /> {rest.campusTag}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-[#FF8A3D]">
                      <Star size={12} fill="currentColor" /> {rest.rating}
                    </span>
                  </div>
                  <p className="mt-2 font-bold text-[#101B4D]">{rest.name}</p>
                  <p className="mt-1 text-xs text-[#5B6485]">{rest.cuisine}</p>
                  <div className="mt-3 flex items-center gap-3 text-[11px] text-[#5B6485]">
                    <span className="inline-flex items-center gap-1">
                      <Clock size={12} /> {rest.deliveryTimeMins} mins
                    </span>
                    <span>Avg ₹{rest.avgForOne}</span>
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Right Column: Checkout & Smart Campus Fulfilment Tracker */}
        <aside className="space-y-6">
          <div className="rounded-2xl border border-[#DCE2F7] bg-white p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <h2 className="inline-flex items-center gap-2 text-base font-bold text-[#101B4D]">
                <ShoppingBag size={18} className="text-[#1645D8]" />
                Your Campus Cart
              </h2>
              <span className="rounded-full bg-[#F4F6FF] px-2.5 py-0.5 text-xs font-bold text-[#1645D8]">
                {cart.reduce((s, c) => s + c.qty, 0)} items
              </span>
            </div>

            {cart.length === 0 ? (
              <p className="rounded-xl bg-[#F4F6FF] p-4 text-center text-xs text-[#5B6485]">
                Add meals from Campus Discovery or AI Meal Finder to test checkout &amp; campus
                fulfilment tracking.
              </p>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2.5">
                  {cart.map(({ item, qty }) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-[#101B4D]">{item.name}</p>
                        <p className="text-xs text-[#5B6485]">₹{item.price} each</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, -1)}
                          className="rounded-lg border border-[#DCE2F7] p-1 text-[#101B4D]"
                        >
                          <X size={12} />
                        </button>
                        <span className="w-5 text-center text-xs font-bold">{qty}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, 1)}
                          className="rounded-lg border border-[#DCE2F7] p-1 text-[#101B4D]"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-xl bg-[#F4F6FF] p-3 text-xs space-y-1.5">
                  <p className="font-semibold text-[#101B4D]">
                    Pickup Hub: <span className="text-[#1645D8]">{pickupPoint}</span>
                  </p>
                  <input
                    type="text"
                    value={deliveryInstructions}
                    onChange={(e) => setDeliveryInstructions(e.target.value)}
                    className="w-full rounded-lg border border-[#DCE2F7] bg-white px-2.5 py-1.5 text-xs text-[#101B4D]"
                    placeholder="Campus delivery note..."
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setCouponApplied((v) => !v)}
                  className="flex w-full items-center justify-between rounded-xl border border-dashed border-[#FF8A3D] bg-[#FFD2B8]/25 px-3 py-2 text-xs font-semibold text-[#101B4D]"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Tag size={14} className="text-[#FF8A3D]" />
                    Demo Coupon: CAMPUS20 (₹20 off ≥ ₹99)
                  </span>
                  <span className="text-[#1645D8]">
                    {couponApplied ? "Applied" : "Apply"}
                  </span>
                </button>

                <div className="space-y-1 border-t border-[#EAEEF9] pt-3 text-xs text-[#5B6485]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span>₹{subtotal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Campus Hub Delivery</span>
                    <span>₹{deliveryFee}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-green-700 font-semibold">
                      <span>Campus Offer (Demo)</span>
                      <span>-₹{discount}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1 text-sm font-extrabold text-[#101B4D]">
                    <span>Total</span>
                    <span>₹{total}</span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={placeDemoOrder}
                  className="w-full rounded-xl bg-[#1645D8] py-3 text-sm font-bold text-white shadow-sm hover:bg-[#101B4D]"
                >
                  Place Prototype Order (Demo Mode)
                </button>
              </div>
            )}
          </div>

          {/* Step 7 & 8: Smart Campus Fulfilment Tracker + Rating */}
          {activeOrder && (
            <div className="rounded-2xl border border-[#1645D8]/25 bg-white p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1645D8]">
                  <Navigation size={15} /> Smart Campus Fulfilment
                </span>
                <span className="rounded-full bg-[#FFD2B8]/60 px-2.5 py-0.5 text-[10px] font-bold text-[#101B4D]">
                  Demo Order #{activeOrder.id}
                </span>
              </div>

              <p className="text-xs text-[#5B6485]">
                Drop Point: <strong className="text-[#101B4D]">{activeOrder.pickupPoint}</strong> •
                ₹{activeOrder.total}
              </p>

              <div className="space-y-2">
                {(
                  [
                    ["CONFIRMED", "Order Confirmed by Outlet"],
                    ["PREPARING", "Kitchen Preparing Meal"],
                    ["AT_CAMPUS_GATE", "Rider at Campus Pickup Hub"],
                    ["DELIVERED", "Handed Over to Student"],
                  ] as [OrderStage, string][]
                ).map(([stage, label]) => {
                  const stages: OrderStage[] = [
                    "CONFIRMED",
                    "PREPARING",
                    "AT_CAMPUS_GATE",
                    "DELIVERED",
                  ];
                  const done = stages.indexOf(stage) <= stages.indexOf(activeOrder.stage);
                  return (
                    <div key={stage} className="flex items-center gap-2.5 text-xs">
                      <CheckCircle2
                        size={15}
                        className={done ? "text-[#1645D8]" : "text-[#CBD5E1]"}
                      />
                      <span className={done ? "font-semibold text-[#101B4D]" : "text-[#8A94B2]"}>
                        {label}
                      </span>
                    </div>
                  );
                })}
              </div>

              {activeOrder.stage !== "DELIVERED" ? (
                <button
                  type="button"
                  onClick={advanceStage}
                  className="w-full rounded-xl bg-[#F4F6FF] py-2 text-xs font-bold text-[#1645D8] hover:bg-[#1645D8] hover:text-white"
                >
                  Simulate Next Fulfilment Step →
                </button>
              ) : (
                <div className="space-y-2 border-t border-[#EAEEF9] pt-3">
                  <p className="text-xs font-bold text-[#101B4D]">Rate Campus Experience</p>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setRatingInput(n)}
                        className={n <= ratingInput ? "text-[#FF8A3D]" : "text-[#CBD5E1]"}
                      >
                        <Star size={18} fill="currentColor" />
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    value={feedbackInput}
                    onChange={(e) => setFeedbackInput(e.target.value)}
                    placeholder="Quick feedback on campus delivery..."
                    className="w-full rounded-lg border border-[#DCE2F7] px-2.5 py-1.5 text-xs"
                  />
                  {activeOrder.rating ? (
                    <div className="space-y-2">
                      <p className="text-xs font-semibold text-green-700">
                        Feedback saved ({activeOrder.rating}/5 ★) — thank you!
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveOrder(null);
                          setFeedbackInput("");
                          setRatingInput(5);
                        }}
                        className="w-full rounded-xl border border-[#DCE2F7] bg-[#F4F6FF] py-2 text-xs font-bold text-[#101B4D]"
                      >
                        Start New Demo Order
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveOrder({
                          ...activeOrder,
                          rating: ratingInput,
                          feedback: feedbackInput,
                        })
                      }
                      className="w-full rounded-xl bg-[#1645D8] py-2 text-xs font-bold text-white"
                    >
                      Submit Feedback
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
