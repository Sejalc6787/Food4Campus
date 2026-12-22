"use client";

import { useEffect } from "react";

const titleByHost: Record<string, string> = {
  "adminpanel.dharfar.com": "Dharfar - Admin Panel",
  "restaurant.dharfar.com": "Dharfar - Restaurant Panel",
};

export function DomainTitle() {
  useEffect(() => {
    const host = window.location.hostname.toLowerCase();
    document.title = titleByHost[host] ?? "Dharfar - Restaurant Panel";
  }, []);

  return null;
}
