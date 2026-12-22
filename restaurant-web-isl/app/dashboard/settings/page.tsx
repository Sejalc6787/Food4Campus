"use client";

import { Header } from "@/components/layout/header";
import { RestaurantLocationSettings, RestaurantHoursSettings } from "@/components/restaurant-location-settings";

export default function RestaurantSettingsPage() {
  return <div className="min-h-screen bg-bg-light">
    <Header title="Restaurant Settings" />
    <div className="max-w-3xl p-4 sm:p-6 space-y-6">
      <RestaurantHoursSettings />
      <RestaurantLocationSettings />
    </div>
  </div>;
}
