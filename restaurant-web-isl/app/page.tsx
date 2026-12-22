import { headers } from "next/headers";
import { redirect } from "next/navigation";

function getLoginPath(host: string | null) {
  const normalizedHost = host?.split(":")[0]?.toLowerCase();
  if (normalizedHost === "adminpanel.dharfar.com") {
    return "/admin/login";
  }
  return "/login";
}

export default async function Home() {
  const headerStore = await headers();
  redirect(getLoginPath(headerStore.get("host")));
}
