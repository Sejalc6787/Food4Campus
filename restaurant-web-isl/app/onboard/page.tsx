import { redirect } from "next/navigation";

export default function OutletOnboardingPage() {
  redirect("/admin/restaurants/new");
}
