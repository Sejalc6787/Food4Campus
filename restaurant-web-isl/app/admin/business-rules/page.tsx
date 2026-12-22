"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button } from "@/components/ui";
import { api } from "@/lib/api/client";
import { toast } from "sonner";

const defaults = {
  order: {
    homeDelivery: true,
    takeaway: true,
    scheduledDelivery: false,
    orderVerificationOtp: true,
    restaurantCanCancel: true,
    deliverymanCanCancel: false,
  },
  refund: {
    refundEnabled: true,
    refundWindowHours: 24,
    reasons: "Wrong item delivered\nFood quality issue\nOrder missing items\nPayment deducted twice",
  },
  appWeb: {
    customerAndroidMinimumVersion: "0.0.12",
    customerAndroidMandatory: false,
    restaurantAndroidMinimumVersion: "1.0.0",
    restaurantAndroidMandatory: false,
    deliveryAndroidMinimumVersion: "1.0.0",
    deliveryAndroidMandatory: false,
  },
  thirdParty: {
    firebasePush: true,
    smsOtp: true,
    email: true,
    recaptcha: false,
  },
};

type RuleSection = keyof typeof defaults;

function ToggleRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-border-light px-4 py-3">
      <p className="text-sm font-medium">{label}</p>
      <button onClick={onChange} className={`relative h-6 w-11 rounded-full transition-colors ${checked ? "bg-primary" : "bg-border-light"}`}>
        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
      </button>
    </div>
  );
}

export default function AdminBusinessRulesPage() {
  const [order, setOrder] = useState(defaults.order);
  const [refund, setRefund] = useState(defaults.refund);
  const [appWeb, setAppWeb] = useState(defaults.appWeb);
  const [thirdParty, setThirdParty] = useState(defaults.thirdParty);
  const [saving, setSaving] = useState<RuleSection | null>(null);

  useEffect(() => {
    (async () => {
      const sections: Array<[RuleSection, any]> = [
        ["order", setOrder],
        ["refund", setRefund],
        ["appWeb", setAppWeb],
        ["thirdParty", setThirdParty],
      ];
      await Promise.all(sections.map(async ([section, setter]) => {
        try {
          const res = await api.get<any>(`/admin/settings/${section}`);
          if (res.data) setter({ ...(defaults as any)[section], ...res.data });
        } catch {
          // Keep defaults.
        }
      }));
    })();
  }, []);

  const save = async (section: RuleSection, data: object) => {
    setSaving(section);
    try {
      await api.put(`/admin/settings/${section}`, data);
      toast.success("Business rules saved");
    } catch {
      toast.error("Failed to save business rules");
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Business Rules" />
      <div className="max-w-4xl p-6">
        <PageHeader
          title="Business Rules"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Business Rules" }]}
        />

        <div className="space-y-6">
          <section className="rounded-xl border border-border-light bg-surface-light p-6">
            <h3 className="mb-4 font-semibold">Order Rules</h3>
            <div className="grid gap-3 md:grid-cols-2">
              {(Object.keys(order) as Array<keyof typeof order>).map((key) => (
                <ToggleRow key={key} label={key.replace(/([A-Z])/g, " $1").trim()} checked={Boolean(order[key])} onChange={() => setOrder({ ...order, [key]: !order[key] })} />
              ))}
            </div>
            <Button className="mt-4" size="sm" isLoading={saving === "order"} onClick={() => save("order", order)}>Save Order Rules</Button>
          </section>

          <section className="rounded-xl border border-border-light bg-surface-light p-6">
            <h3 className="mb-4 font-semibold">Refund Settings</h3>
            <div className="space-y-3">
              <ToggleRow label="Refund Enabled" checked={refund.refundEnabled} onChange={() => setRefund({ ...refund, refundEnabled: !refund.refundEnabled })} />
              <input className="w-full rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" type="number" value={refund.refundWindowHours} onChange={(e) => setRefund({ ...refund, refundWindowHours: Number(e.target.value) })} />
              <textarea className="min-h-[120px] w-full rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" value={refund.reasons} onChange={(e) => setRefund({ ...refund, reasons: e.target.value })} />
            </div>
            <Button className="mt-4" size="sm" isLoading={saving === "refund"} onClick={() => save("refund", refund)}>Save Refund Settings</Button>
          </section>

          <section className="rounded-xl border border-border-light bg-surface-light p-6">
            <h3 className="mb-4 font-semibold">App & Web Settings</h3>
            <div className="grid gap-3 md:grid-cols-2">
              <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" value={appWeb.customerAndroidMinimumVersion} onChange={(e) => setAppWeb({ ...appWeb, customerAndroidMinimumVersion: e.target.value })} placeholder="Customer minimum version" />
              <ToggleRow label="Customer mandatory update" checked={appWeb.customerAndroidMandatory} onChange={() => setAppWeb({ ...appWeb, customerAndroidMandatory: !appWeb.customerAndroidMandatory })} />
              <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" value={appWeb.restaurantAndroidMinimumVersion} onChange={(e) => setAppWeb({ ...appWeb, restaurantAndroidMinimumVersion: e.target.value })} placeholder="Restaurant minimum version" />
              <ToggleRow label="Restaurant mandatory update" checked={appWeb.restaurantAndroidMandatory} onChange={() => setAppWeb({ ...appWeb, restaurantAndroidMandatory: !appWeb.restaurantAndroidMandatory })} />
              <input className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary" value={appWeb.deliveryAndroidMinimumVersion} onChange={(e) => setAppWeb({ ...appWeb, deliveryAndroidMinimumVersion: e.target.value })} placeholder="Delivery minimum version" />
              <ToggleRow label="Delivery mandatory update" checked={appWeb.deliveryAndroidMandatory} onChange={() => setAppWeb({ ...appWeb, deliveryAndroidMandatory: !appWeb.deliveryAndroidMandatory })} />
            </div>
            <Button className="mt-4" size="sm" isLoading={saving === "appWeb"} onClick={() => save("appWeb", appWeb)}>Save App Settings</Button>
          </section>

          <section className="rounded-xl border border-border-light bg-surface-light p-6">
            <h3 className="mb-4 font-semibold">3rd Party Configuration Flags</h3>
            <div className="grid gap-3 md:grid-cols-2">
              {(Object.keys(thirdParty) as Array<keyof typeof thirdParty>).map((key) => (
                <ToggleRow key={key} label={key.replace(/([A-Z])/g, " $1").trim()} checked={Boolean(thirdParty[key])} onChange={() => setThirdParty({ ...thirdParty, [key]: !thirdParty[key] })} />
              ))}
            </div>
            <Button className="mt-4" size="sm" isLoading={saving === "thirdParty"} onClick={() => save("thirdParty", thirdParty)}>Save 3rd Party Flags</Button>
          </section>
        </div>
      </div>
    </div>
  );
}
