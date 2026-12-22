"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  ClipboardList,
  Layers,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { Food4CampusLogo } from "@/components/brand-logo";

const navItems = [
  { href: "/campus", label: "Explore", icon: UtensilsCrossed },
  { href: "/campus/group-order", label: "Group Order", icon: Users },
  { href: "/campus/research", label: "Research Survey", icon: ClipboardList },
  { href: "/campus/swiggy-impact", label: "Swiggy MCP & Impact", icon: Layers },
  { href: "/campus/pitch", label: "5-Slide Pitch", icon: BarChart3 },
];

export function CampusNav() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[#DCE2F7] bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/campus" className="inline-flex items-center">
            <Food4CampusLogo theme="light" size="sm" />
          </Link>
          <span className="hidden rounded-full bg-[#F4F6FF] px-3 py-1 text-[11px] font-semibold text-[#1645D8] sm:inline-flex">
            Swiggy Food for Thought 2.0 Prototype
          </span>
        </div>

        <nav className="flex flex-wrap items-center gap-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? "bg-[#1645D8] text-white shadow-xs"
                    : "text-[#5B6485] hover:bg-[#F4F6FF] hover:text-[#101B4D]"
                }`}
              >
                <Icon size={15} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <Link
            href="/login"
            className="rounded-xl border border-[#DCE2F7] px-3 py-1.5 text-xs font-semibold text-[#101B4D] hover:bg-[#F4F6FF]"
          >
            Restaurant / Admin Login
          </Link>
        </div>
      </div>
    </header>
  );
}
