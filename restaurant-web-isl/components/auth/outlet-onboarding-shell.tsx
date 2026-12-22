"use client";

import { useState } from "react";
import { LocationPicker, resolvePlace } from "@/components/ui/location-picker";
import { useRouter } from "next/navigation";
import { Button, Input } from "@/components/ui";
import { useTenant } from "@/lib/whitelabel";
import { useAuthStore } from "@/lib/stores/auth-store";

interface OnboardingForm {
  ownerName: string;
  ownerEmail: string;
  phone: string;
  otp: string;
  restaurantName: string;
  restaurantSlug: string;
  restaurantDescription: string;
  restaurantPhone: string;
  restaurantEmail: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode: string;
  latitude: string;
  longitude: string;
  cuisineTypes: string;
  openingTime: string;
  closingTime: string;
  prepTimeMinutes: string;
  minOrderAmount: string;
  deliveryFee: string;
  deliveryRadius: string;
  initialCategories: string;
  logoUrl: string;
  coverImageUrl: string;
  isPureVeg: boolean;
  hasTableBooking: boolean;
}

interface OutletOnboardingShellProps {
  backToLoginHref: string;
}

export function OutletOnboardingShell({ backToLoginHref }: OutletOnboardingShellProps) {
  const tenant = useTenant();
  const router = useRouter();
  const { sendOtp, completeOutletOnboarding, isLoading, error, clearError } = useAuthStore();
  const [step, setStep] = useState<"verify" | "details">("verify");
  const [otpSent, setOtpSent] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<OnboardingForm>({
    ownerName: "",
    ownerEmail: "",
    phone: "",
    otp: "",
    restaurantName: "",
    restaurantSlug: "",
    restaurantDescription: "",
    restaurantPhone: "",
    restaurantEmail: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "",
    pincode: "",
    latitude: "",
    longitude: "",
    cuisineTypes: "",
    openingTime: "",
    closingTime: "",
    prepTimeMinutes: "",
    minOrderAmount: "",
    deliveryFee: "",
    deliveryRadius: "",
    initialCategories: "Starters, Main Course, Beverages",
    logoUrl: "",
    coverImageUrl: "",
    isPureVeg: false,
    hasTableBooking: false,
  });

  const update = (key: keyof OnboardingForm, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationError("Browser location is not available.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const place = await resolvePlace(position.coords.latitude, position.coords.longitude);
          setForm(prev => ({ ...prev, latitude: String(place.latitude), longitude: String(place.longitude), addressLine1: place.address, city: place.city, state: place.state, pincode: place.pincode }));
          setLocationError(null);
        } catch { setLocationError("Unable to find address. Select location again."); }
      },
      () => setLocationError("Allow location access to onboard outlet."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  const normalizedPhone = form.phone.startsWith("+")
    ? form.phone
    : `${tenant.locale.phonePrefix}${form.phone}`;

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    const sent = await sendOtp(normalizedPhone);
    if (sent) {
      setOtpSent(true);
    }
  };

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.otp || form.otp.length !== 6) {
      return;
    }
    setStep("details");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();
    setFormError(null);
    if (!form.latitude || !form.longitude) {
      setLocationError("Use current location before creating outlet.");
      return;
    }
    if (!form.openingTime || !form.closingTime) {
      setFormError("Opening and closing time are required.");
      return;
    }
    if (!form.prepTimeMinutes || !form.minOrderAmount || !form.deliveryFee || !form.deliveryRadius) {
      setFormError("Prep time, min order, delivery fee, and delivery radius are required.");
      return;
    }

    const success = await completeOutletOnboarding({
      phone: normalizedPhone,
      otp: form.otp,
      ownerName: form.ownerName,
      ownerEmail: form.ownerEmail || undefined,
      restaurantName: form.restaurantName,
      restaurantSlug: form.restaurantSlug || undefined,
      restaurantDescription: form.restaurantDescription || undefined,
      restaurantPhone: form.restaurantPhone || normalizedPhone,
      restaurantEmail: form.restaurantEmail || undefined,
      addressLine1: form.addressLine1,
      addressLine2: form.addressLine2 || undefined,
      city: form.city,
      state: form.state,
      pincode: form.pincode,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      cuisineTypes: form.cuisineTypes
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
      openingTime: form.openingTime || undefined,
      closingTime: form.closingTime || undefined,
      prepTimeMinutes: Number(form.prepTimeMinutes),
      minOrderAmount: Number(form.minOrderAmount),
      deliveryFee: Number(form.deliveryFee),
      deliveryRadius: form.deliveryRadius ? Number(form.deliveryRadius) : undefined,
      logoUrl: form.logoUrl || undefined,
      coverImageUrl: form.coverImageUrl || undefined,
      isPureVeg: form.isPureVeg,
      hasTableBooking: form.hasTableBooking,
      initialCategories: form.initialCategories
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    });

    if (success) {
      router.replace("/dashboard/menu");
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(249,115,22,0.12),_transparent_40%),linear-gradient(180deg,#fffdf8_0%,#fff7ed_100%)] px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-5xl grid gap-6 sm:gap-8 lg:grid-cols-[1.1fr_1fr]">
        <section className="rounded-[24px] sm:rounded-[28px] border border-orange-200 bg-white/80 p-5 sm:p-8 shadow-[0_24px_80px_rgba(234,88,12,0.12)] backdrop-blur">
          <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.18em] text-orange-600">Restaurant Partner Onboarding</p>
          <h1 className="mt-3 sm:mt-4 text-2xl sm:text-4xl font-extrabold leading-tight text-slate-900">
            Bring any outlet online and start listing food items in minutes.
          </h1>
          <p className="mt-3 sm:mt-4 max-w-xl text-sm leading-6 text-slate-600">
            Verify your phone, create your outlet profile, and land directly in the owner menu dashboard to add categories and dishes.
          </p>
          <div className="mt-6 sm:mt-8 grid gap-3 sm:gap-4 sm:grid-cols-3">
            <FeatureCard title="Self-Serve" text="Owners can onboard without admin intervention." />
            <FeatureCard title="Ready Menu" text="Starter categories are created automatically." />
            <FeatureCard title="Owner Access" text="Login drops the outlet into menu management." />
          </div>
        </section>

        <section className="rounded-[24px] sm:rounded-[28px] border border-border-light bg-surface-light p-5 sm:p-8 shadow-xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-text-secondary">
                Step {step === "verify" ? "1 of 2" : "2 of 2"}
              </p>
              <h2 className="mt-2 text-xl sm:text-2xl font-bold">
                {step === "verify" ? "Verify Owner Phone" : "Outlet Details"}
              </h2>
            </div>
            <Button variant="ghost" type="button" onClick={() => router.push(backToLoginHref)}>
              Back to login
            </Button>
          </div>

          {(error || formError) && (
            <div className="mb-4 rounded-xl bg-danger/10 p-3 text-sm font-medium text-danger">
              {error || formError}
            </div>
          )}

          {step === "verify" ? (
            <div className="space-y-6">
              <form onSubmit={handleSendOtp} className="space-y-4">
                <Input
                  label="Owner Name"
                  value={form.ownerName}
                  onChange={(e) => update("ownerName", e.target.value)}
                  placeholder="Outlet owner full name"
                  required
                />
                <Input
                  label="Owner Email"
                  type="email"
                  value={form.ownerEmail}
                  onChange={(e) => update("ownerEmail", e.target.value)}
                  placeholder="owner@restaurant.com"
                />
                <Input
                  label="Phone Number"
                  type="tel"
                  value={form.phone}
                  onChange={(e) => update("phone", e.target.value)}
                  placeholder="9876543210"
                  required
                />
                <Button type="submit" className="w-full" isLoading={isLoading}>
                  {otpSent ? "Resend OTP" : "Send OTP"}
                </Button>
              </form>

              {otpSent && (
                <form onSubmit={handleContinue} className="space-y-4 rounded-2xl border border-border-light bg-bg-light p-4">
                  <Input
                    label="OTP"
                    value={form.otp}
                    onChange={(e) => update("otp", e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                    required
                  />
                  <Button type="submit" className="w-full">
                    Continue to Outlet Setup
                  </Button>
                </form>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input label="Outlet Name" value={form.restaurantName} onChange={(e) => update("restaurantName", e.target.value)} required />
              <Input label="Preferred Slug" value={form.restaurantSlug} onChange={(e) => update("restaurantSlug", e.target.value.toLowerCase())} placeholder="optional-custom-slug" />
              <Input label="Outlet Email" type="email" value={form.restaurantEmail} onChange={(e) => update("restaurantEmail", e.target.value)} />
              <Input label="Outlet Phone" value={form.restaurantPhone} onChange={(e) => update("restaurantPhone", e.target.value)} placeholder={normalizedPhone} />
              <div>
                <label className="mb-1.5 block text-sm font-medium text-text-primary">Description</label>
                <textarea
                  value={form.restaurantDescription}
                  onChange={(e) => update("restaurantDescription", e.target.value)}
                  className="min-h-[88px] w-full rounded-lg border border-border-light bg-surface-light px-3 py-2.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/40"
                  placeholder="What makes this outlet special?"
                />
              </div>
              <Input label="Address Line 1" value={form.addressLine1} onChange={(e) => update("addressLine1", e.target.value)} required />
              <Input label="Address Line 2" value={form.addressLine2} onChange={(e) => update("addressLine2", e.target.value)} />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="City" value={form.city} onChange={(e) => update("city", e.target.value)} required />
                <Input label="State" value={form.state} onChange={(e) => update("state", e.target.value)} required />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Pincode" value={form.pincode} onChange={(e) => update("pincode", e.target.value)} required />
                <Input label="Cuisine Types" value={form.cuisineTypes} onChange={(e) => update("cuisineTypes", e.target.value)} placeholder="North Indian, Chinese, Tandoor" />
              </div>
              <LocationPicker latitude={form.latitude ? Number(form.latitude) : undefined} longitude={form.longitude ? Number(form.longitude) : undefined} address={form.addressLine1} onSelect={place => setForm(prev => ({ ...prev, latitude: String(place.latitude), longitude: String(place.longitude), addressLine1: place.address, city: place.city, state: place.state, pincode: place.pincode }))} />
              <div className="rounded-xl border border-border-light bg-bg-light p-4">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text-primary">Outlet Location *</p>
                    <p className="mt-1 text-xs text-text-secondary break-words">
                      {form.latitude && form.longitude
                        ? [form.addressLine1, form.city].filter(Boolean).join(", ") || "Outlet location captured"
                        : "Capture exact outlet GPS for routing."}
                    </p>
                    {locationError && (
                      <p className="mt-1 text-xs font-semibold text-red-600">{locationError}</p>
                    )}
                  </div>
                  <Button type="button" variant="outline" onClick={useCurrentLocation} className="shrink-0">
                    Use current location
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input label="Opening Time *" type="time" value={form.openingTime} onChange={(e) => update("openingTime", e.target.value)} />
                <Input label="Closing Time *" type="time" value={form.closingTime} onChange={(e) => update("closingTime", e.target.value)} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input label="Prep Time (min) *" type="number" value={form.prepTimeMinutes} onChange={(e) => update("prepTimeMinutes", e.target.value)} placeholder="e.g. 30" />
                <Input label="Min Order *" type="number" value={form.minOrderAmount} onChange={(e) => update("minOrderAmount", e.target.value)} placeholder="e.g. 100" />
                <Input label="Delivery Fee *" type="number" value={form.deliveryFee} onChange={(e) => update("deliveryFee", e.target.value)} placeholder="e.g. 30" />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Input label="Delivery Radius (km) *" type="number" value={form.deliveryRadius} onChange={(e) => update("deliveryRadius", e.target.value)} placeholder="e.g. 10" />
                <Input label="Logo URL" value={form.logoUrl} onChange={(e) => update("logoUrl", e.target.value)} />
                <Input label="Cover Image URL" value={form.coverImageUrl} onChange={(e) => update("coverImageUrl", e.target.value)} />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-text-primary">Initial Categories</label>
                <textarea
                  value={form.initialCategories}
                  onChange={(e) => update("initialCategories", e.target.value)}
                  className="min-h-[72px] w-full rounded-lg border border-border-light bg-surface-light px-3 py-2.5 text-sm outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/40"
                  placeholder="Starters, Main Course, Beverages"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex items-center gap-3 rounded-xl border border-border-light bg-bg-light px-4 py-3 text-sm font-medium">
                  <input type="checkbox" checked={form.isPureVeg} onChange={(e) => update("isPureVeg", e.target.checked)} />
                  Pure Veg Outlet
                </label>
                <label className="flex items-center gap-3 rounded-xl border border-border-light bg-bg-light px-4 py-3 text-sm font-medium">
                  <input type="checkbox" checked={form.hasTableBooking} onChange={(e) => update("hasTableBooking", e.target.checked)} />
                  Offers Table Booking
                </label>
              </div>
              <Button type="submit" className="w-full" isLoading={isLoading}>
                Create Outlet & Open Owner Dashboard
              </Button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}

function FeatureCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-2xl border border-orange-100 bg-orange-50/70 p-4">
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      <p className="mt-2 text-xs leading-5 text-slate-600">{text}</p>
    </div>
  );
}
