"use client";

import { useEffect } from "react";

const titleByHost: Record<string, string> = {
  "adminpanel.dharfar.com": "Food4Campus - Admin Panel",
  "restaurant.dharfar.com": "Food4Campus - Restaurant Panel",
};

export function DomainTitle() {
  useEffect(() => {
    const host = window.location.hostname.toLowerCase();
    document.title = titleByHost[host] ?? "Food4Campus - Restaurant Panel";
  }, []);

  return null;
}
