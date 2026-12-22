"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Input, Select } from "@/components/ui";
import { useTenant } from "@/lib/whitelabel";
import { api } from "@/lib/api/client";
import { toast } from "sonner";
import { Save, Globe, Bell, Shield, Database, CreditCard, ReceiptText, Image } from "lucide-react";

const DEFAULTS = {
  general: {
    platformName: "Food4Campus",
    supportEmail: "support@dharfar.com",
    supportPhone: "+91 9876543210",
    defaultCurrency: "INR",
    defaultLanguage: "en",
    timezone: "Asia/Kolkata",
  },
  delivery: {
    deliveryRadius: "12",
    baseFee: "30",
    feePerKm: "10",
    freeDeliveryDistanceKm: "3",
    freeDeliveryAbove: "499",
    minOrderAmount: "100",
    enforceServiceRadius: true,
    demoSimulationEnabled: false,
  },
  commission: {
    platformCommission: "15",
    deliveryCommission: "10",
    paymentGatewayFee: "2",
  },
  notifications: {
    emailNotifications: true,
    smsNotifications: true,
    pushNotifications: true,
    orderAlerts: true,
    reviewAlerts: true,
  },
  payment: {
    razorpay: true,
    cashOnDelivery: true,
    upi: false,
    cards: true,
  },
  charges: {
    deliveryFeeEnabled: true,
    packagingFeeEnabled: true,
    taxesAndChargesEnabled: true,
  },
  home: {
    showTemplateBanners: true,
  },
};

function ToggleRow({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: () => void }) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-lg border border-border-light px-4 py-3">
      <div>
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="mt-1 text-xs text-text-secondary">{hint}</p>}
      </div>
      <button type="button" onClick={onChange} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-primary" : "bg-border-light"}`}>
        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
      </button>
    </div>
  );
}

async function loadSection<T>(section: string, fallback: T): Promise<T> {
  try {
    const res = await api.get<any>(`/admin/settings/${section}`);
    return (res.data as T) ?? fallback;
  } catch {
    return fallback;
  }
}

export default function AdminSettingsPage() {
  const tenant = useTenant();

  const [general, setGeneral] = useState({ ...DEFAULTS.general, platformName: tenant.name, defaultCurrency: tenant.locale.currency });
  const [delivery, setDelivery] = useState(DEFAULTS.delivery);
  const [commission, setCommission] = useState(DEFAULTS.commission);
  const [notifications, setNotifications] = useState(DEFAULTS.notifications);
  const [payment, setPayment] = useState(DEFAULTS.payment);
  const [charges, setCharges] = useState(DEFAULTS.charges);
  const [home, setHome] = useState(DEFAULTS.home);
  const [saving, setSaving] = useState<string | null>(null);

  // Load all sections from the API on mount
  useEffect(() => {
    (async () => {
      const [g, d, c, n, p, ch, h] = await Promise.all([
        loadSection("general", { ...DEFAULTS.general, platformName: tenant.name, defaultCurrency: tenant.locale.currency }),
        loadSection("delivery", DEFAULTS.delivery),
        loadSection("commission", DEFAULTS.commission),
        loadSection("notifications", DEFAULTS.notifications),
        loadSection("payment", DEFAULTS.payment),
        loadSection("charges", DEFAULTS.charges),
        loadSection("home", DEFAULTS.home),
      ]);
      if (g) setGeneral(g as typeof DEFAULTS.general);
      if (d) setDelivery({ ...DEFAULTS.delivery, ...(d as Partial<typeof DEFAULTS.delivery>) });
      if (c) setCommission(c as typeof DEFAULTS.commission);
      if (n) setNotifications(n as typeof DEFAULTS.notifications);
      if (p) setPayment(p as typeof DEFAULTS.payment);
      if (ch) setCharges(ch as typeof DEFAULTS.charges);
      if (h) setHome({ ...DEFAULTS.home, ...(h as Partial<typeof DEFAULTS.home>) });
    })();
  }, []);

  const handleSave = async (section: string, data: object) => {
    setSaving(section);
    try {
      await api.put(`/admin/settings/${section}`, data);
      toast.success(`${section.charAt(0).toUpperCase() + section.slice(1)} settings saved`);
    } catch {
      toast.error(`Failed to save ${section} settings`);
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Settings" />
      <div className="p-6 max-w-3xl">
        <PageHeader
          title="Platform Settings"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Settings" }]}
        />

        <div className="space-y-6">
          {/* General */}
          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <Globe size={18} /> General
            </h3>
            <div className="space-y-4">
              <Input label="Platform Name" value={general.platformName} onChange={(e) => setGeneral({ ...general, platformName: e.target.value })} />
              <div className="grid grid-cols-2 gap-4">
                <Input label="Support Email" type="email" value={general.supportEmail} onChange={(e) => setGeneral({ ...general, supportEmail: e.target.value })} />
                <Input label="Support Phone" value={general.supportPhone} onChange={(e) => setGeneral({ ...general, supportPhone: e.target.value })} />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <Select
                  label="Currency"
                  value={general.defaultCurrency}
                  onChange={(e) => setGeneral({ ...general, defaultCurrency: e.target.value })}
                  options={[{ value: "INR", label: "INR (₹)" }, { value: "USD", label: "USD ($)" }, { value: "EUR", label: "EUR (€)" }]}
                />
                <Select
                  label="Language"
                  value={general.defaultLanguage}
                  onChange={(e) => setGeneral({ ...general, defaultLanguage: e.target.value })}
                  options={[{ value: "en", label: "English" }, { value: "hi", label: "Hindi" }]}
                />
                <Select
                  label="Timezone"
                  value={general.timezone}
                  onChange={(e) => setGeneral({ ...general, timezone: e.target.value })}
                  options={[
                    { value: "Asia/Kolkata", label: "IST (UTC+5:30)" },
                    { value: "America/New_York", label: "EST (UTC-5)" },
                    { value: "Europe/London", label: "GMT (UTC+0)" },
                  ]}
                />
              </div>
              <Button size="sm" icon={<Save size={14} />} onClick={() => handleSave("general", general)} isLoading={saving === "general"}>
                Save General
              </Button>
            </div>
          </section>

          {/* Delivery */}
          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <Database size={18} /> Delivery &amp; Pricing
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Input label="Max Service Radius (km)" type="number" value={delivery.deliveryRadius} onChange={(e) => setDelivery({ ...delivery, deliveryRadius: e.target.value })} />
                <Input label={`Base Delivery Fee (${tenant.locale.currencySymbol})`} type="number" value={delivery.baseFee} onChange={(e) => setDelivery({ ...delivery, baseFee: e.target.value })} />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <Input label="Base Fee Distance (km)" type="number" value={delivery.freeDeliveryDistanceKm} onChange={(e) => setDelivery({ ...delivery, freeDeliveryDistanceKm: e.target.value })} />
                <Input label={`Extra Price per KM (${tenant.locale.currencySymbol})`} type="number" value={delivery.feePerKm} onChange={(e) => setDelivery({ ...delivery, feePerKm: e.target.value })} />
                <Input label={`Free Delivery Above (${tenant.locale.currencySymbol})`} type="number" value={delivery.freeDeliveryAbove} onChange={(e) => setDelivery({ ...delivery, freeDeliveryAbove: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input label={`Min Order (${tenant.locale.currencySymbol})`} type="number" value={delivery.minOrderAmount} onChange={(e) => setDelivery({ ...delivery, minOrderAmount: e.target.value })} />
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                <ToggleRow
                  label="Enforce service radius"
                  hint="Off for testing: checkout works outside radius."
                  checked={delivery.enforceServiceRadius}
                  onChange={() => setDelivery({ ...delivery, enforceServiceRadius: !delivery.enforceServiceRadius })}
                />
                <ToggleRow
                  label="Demo delivery simulation"
                  hint="Use only when live rider GPS is unavailable."
                  checked={delivery.demoSimulationEnabled}
                  onChange={() => setDelivery({ ...delivery, demoSimulationEnabled: !delivery.demoSimulationEnabled })}
                />
              </div>
              <Button size="sm" icon={<Save size={14} />} onClick={() => handleSave("delivery", delivery)} isLoading={saving === "delivery"}>
                Save Delivery
              </Button>
            </div>
          </section>

          {/* Commission */}
          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <Shield size={18} /> Commission
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-4">
                <Input label="Platform Commission (%)" type="number" value={commission.platformCommission} onChange={(e) => setCommission({ ...commission, platformCommission: e.target.value })} />
                <Input label="Delivery Commission (%)" type="number" value={commission.deliveryCommission} onChange={(e) => setCommission({ ...commission, deliveryCommission: e.target.value })} />
                <Input label="Payment Gateway (%)" type="number" value={commission.paymentGatewayFee} onChange={(e) => setCommission({ ...commission, paymentGatewayFee: e.target.value })} />
              </div>
              <Button size="sm" icon={<Save size={14} />} onClick={() => handleSave("commission", commission)} isLoading={saving === "commission"}>
                Save Commission
              </Button>
            </div>
          </section>

          {/* Notifications */}
          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <Bell size={18} /> Notifications
            </h3>
            <div className="space-y-4">
              {(Object.entries(notifications) as Array<[keyof typeof notifications, boolean]>).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between">
                  <p className="text-sm font-medium capitalize">{key.replace(/([A-Z])/g, " $1").trim()}</p>
                  <button
                    onClick={() => setNotifications({ ...notifications, [key]: !value })}
                    className={`relative w-11 h-6 rounded-full transition-colors ${value ? "bg-primary" : "bg-border-light"}`}
                  >
                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${value ? "translate-x-5" : ""}`} />
                  </button>
                </div>
              ))}
              <Button size="sm" icon={<Save size={14} />} onClick={() => handleSave("notifications", notifications)} isLoading={saving === "notifications"}>
                Save Notifications
              </Button>
            </div>
          </section>

          {/* Charges */}
          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <ReceiptText size={18} /> Charges
            </h3>
            <div className="space-y-4">
              {(Object.entries(charges) as Array<[keyof typeof charges, boolean]>).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between">
                  <p className="text-sm font-medium">
                    {key === "deliveryFeeEnabled"
                      ? "Delivery Fee"
                      : key === "packagingFeeEnabled"
                        ? "Packing Fee"
                        : "Taxes & Charges"}
                  </p>
                  <button
                    onClick={() => setCharges({ ...charges, [key]: !value })}
                    className={`relative w-11 h-6 rounded-full transition-colors ${value ? "bg-primary" : "bg-border-light"}`}
                  >
                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${value ? "translate-x-5" : ""}`} />
                  </button>
                </div>
              ))}
              <Button size="sm" icon={<Save size={14} />} onClick={() => handleSave("charges", charges)} isLoading={saving === "charges"}>
                Save Charges
              </Button>
            </div>
          </section>

          {/* Home Banners */}
          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <Image size={18} /> Home Banners
            </h3>
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-sm font-medium">Show template banners in consumer app</p>
                  <p className="mt-1 text-xs text-text-secondary">
                    Controls the bundled template slideshow banners. The 30-40% price promise banner remains permanent.
                  </p>
                </div>
                <button
                  onClick={() => setHome({ ...home, showTemplateBanners: !home.showTemplateBanners })}
                  className={`relative mt-1 h-6 w-11 rounded-full transition-colors ${home.showTemplateBanners ? "bg-primary" : "bg-border-light"}`}
                  aria-label="Toggle template banners"
                >
                  <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${home.showTemplateBanners ? "translate-x-5" : ""}`} />
                </button>
              </div>
              <Button size="sm" icon={<Save size={14} />} onClick={() => handleSave("home", home)} isLoading={saving === "home"}>
                Save Home Banners
              </Button>
            </div>
          </section>

          {/* Payment Methods */}
          <section className="bg-surface-light rounded-xl border border-border-light p-6">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <CreditCard size={18} /> Payment Methods
            </h3>
            <div className="space-y-4">
              {(Object.entries(payment) as Array<[keyof typeof payment, boolean]>).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between">
                  <p className="text-sm font-medium capitalize">{key.replace(/([A-Z])/g, " $1").trim()}</p>
                  <button
                    onClick={() => setPayment({ ...payment, [key]: !value })}
                    className={`relative w-11 h-6 rounded-full transition-colors ${value ? "bg-primary" : "bg-border-light"}`}
                  >
                    <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${value ? "translate-x-5" : ""}`} />
                  </button>
                </div>
              ))}
              <Button size="sm" icon={<Save size={14} />} onClick={() => handleSave("payment", payment)} isLoading={saving === "payment"}>
                Save Payment Methods
              </Button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
