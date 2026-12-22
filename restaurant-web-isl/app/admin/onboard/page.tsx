import { redirect } from "next/navigation";

export default function AdminOnboardPage() {
  redirect("/admin/restaurants/new");
}
