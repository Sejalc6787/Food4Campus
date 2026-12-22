"use client";

import { useEffect, useState } from "react";
import { RestaurantLocationSettings } from "@/components/restaurant-location-settings";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Input, Select } from "@/components/ui";
import { unlockNotificationSound } from "@/lib/realtime/notification-sound";
import { useKitchenStore } from "@/lib/stores/kitchen-store";
import { Volume2, VolumeX, Printer, Monitor, Clock, Save } from "lucide-react";
import { toast } from "sonner";

export default function KitchenSettingsPage() {
  const { soundEnabled, toggleSound, hydrateSoundSetting } = useKitchenStore();

  const [settings, setSettings] = useState({
    autoPrint: false,
    defaultPrepTime: "20",
    displayDensity: "comfortable",
    autoRefreshInterval: "15",
    showCompletedOrders: true,
    orderAlertSound: "bell",
    language: "en",
  });

  useEffect(() => {
    hydrateSoundSetting();
    queueMicrotask(() => {
      try {
        const saved = localStorage.getItem("kitchen_settings");
        if (saved) {
          setSettings((prev) => ({ ...prev, ...JSON.parse(saved) }));
        }
      } catch {
        // Ignore invalid saved settings
      }
    });
  }, [hydrateSoundSetting]);

  const handleSave = () => {
    localStorage.setItem("kitchen_settings", JSON.stringify(settings));
    toast.success("Kitchen settings saved");
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Kitchen Settings" />
      <div className="p-4 sm:p-6 max-w-2xl">
        <PageHeader title="Display & Sound" breadcrumbs={[{ label: "Kitchen", href: "/admin/kitchen" }, { label: "Settings" }]} />

        <div className="space-y-6">
          <RestaurantLocationSettings />
          {/* Sound */}
          <section className="bg-surface-light rounded-xl border border-border-light p-4 sm:p-6">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />} Sound Notifications
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium">Order alert sound</p>
                  <p className="text-xs text-text-secondary">Play a sound when new orders arrive</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void unlockNotificationSound({ replayMissed: false });
                    toggleSound();
                  }}
                  className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${soundEnabled ? "bg-primary" : "bg-border-light"}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${soundEnabled ? "translate-x-5" : ""}`} />
                </button>
              </div>
              <Select
                label="Alert Sound"
                value={settings.orderAlertSound}
                onChange={(e) => setSettings({ ...settings, orderAlertSound: e.target.value })}
                options={[
                  { value: "bell", label: "Bell" },
                  { value: "chime", label: "Chime" },
                  { value: "ding", label: "Ding" },
                  { value: "alert", label: "Alert" },
                ]}
              />
            </div>
          </section>

          {/* Display */}
          <section className="bg-surface-light rounded-xl border border-border-light p-4 sm:p-6">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <Monitor size={18} /> Display
            </h3>
            <div className="space-y-4">
              <Select
                label="Display Density"
                value={settings.displayDensity}
                onChange={(e) => setSettings({ ...settings, displayDensity: e.target.value })}
                options={[
                  { value: "compact", label: "Compact" },
                  { value: "comfortable", label: "Comfortable" },
                  { value: "spacious", label: "Spacious" },
                ]}
              />
              <div className="flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium">Show completed orders</p>
                  <p className="text-xs text-text-secondary">Display delivered/completed orders in the queue</p>
                </div>
                <button
                  onClick={() => setSettings({ ...settings, showCompletedOrders: !settings.showCompletedOrders })}
                  className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${settings.showCompletedOrders ? "bg-primary" : "bg-border-light"}`}
                >
                  <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${settings.showCompletedOrders ? "translate-x-5" : ""}`} />
                </button>
              </div>
            </div>
          </section>

          {/* Prep defaults */}
          <section className="bg-surface-light rounded-xl border border-border-light p-4 sm:p-6">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <Clock size={18} /> Preparation Defaults
            </h3>
            <div className="space-y-4">
              <Input
                label="Default Prep Time (minutes)"
                type="number"
                value={settings.defaultPrepTime}
                onChange={(e) => setSettings({ ...settings, defaultPrepTime: e.target.value })}
              />
              <Select
                label="Auto-refresh interval"
                value={settings.autoRefreshInterval}
                onChange={(e) => setSettings({ ...settings, autoRefreshInterval: e.target.value })}
                options={[
                  { value: "5", label: "5 seconds" },
                  { value: "10", label: "10 seconds" },
                  { value: "15", label: "15 seconds" },
                  { value: "30", label: "30 seconds" },
                  { value: "60", label: "60 seconds" },
                ]}
              />
            </div>
          </section>

          {/* Printing */}
          <section className="bg-surface-light rounded-xl border border-border-light p-4 sm:p-6">
            <h3 className="font-semibold text-sm mb-4 flex items-center gap-2">
              <Printer size={18} /> Printing
            </h3>
            <div className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-medium">Auto-print KOT</p>
                <p className="text-xs text-text-secondary">Automatically print Kitchen Order Ticket on new orders</p>
              </div>
              <button
                onClick={() => setSettings({ ...settings, autoPrint: !settings.autoPrint })}
                className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${settings.autoPrint ? "bg-primary" : "bg-border-light"}`}
              >
                <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${settings.autoPrint ? "translate-x-5" : ""}`} />
              </button>
            </div>
          </section>

          <Button icon={<Save size={16} />} onClick={handleSave} className="w-full">
            Save Settings
          </Button>
        </div>
      </div>
    </div>
  );
}
