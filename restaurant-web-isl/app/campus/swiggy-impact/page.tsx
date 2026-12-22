"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle2, Globe, Layers, TrendingUp } from "lucide-react";
import { getSwiggyMcpStatus } from "@/lib/swiggy/swiggy-mcp-adapter";

export default function SwiggyImpactPage() {
  const mcp = getSwiggyMcpStatus();
  const [surveyCount, setSurveyCount] = useState<number | null>(null);

  useEffect(() => {
    fetch("/api/research")
      .then((r) => r.json())
      .then((j) => setSurveyCount(typeof j.count === "number" ? j.count : 0))
      .catch(() => setSurveyCount(0));
  }, []);

  return (
    <div className="space-y-8">
      {/* Swiggy MCP Section */}
      <section className="rounded-3xl border border-[#DCE2F7] bg-white p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFD2B8]/60 px-3 py-1 text-xs font-bold text-[#101B4D]">
              <Globe size={14} className="text-[#FF8A3D]" /> Swiggy Food MCP Architecture
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-[#101B4D] sm:text-3xl">
              Connecting Food4Campus to Swiggy&apos;s Ecosystem
            </h1>
            <p className="mt-1 text-sm text-[#5B6485] max-w-2xl">
              Food4Campus is designed as a complementary campus experience layer on top of
              Swiggy&apos;s documented Food MCP Server ({mcp.serverUrl}).
            </p>
          </div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 max-w-sm">
            <p className="font-bold flex items-center gap-1.5">
              <AlertCircle size={15} /> Status: Integration-Ready (Not Connected)
            </p>
            <p className="mt-1">
              Auth: {mcp.authProtocol}. No Swiggy MCP server or OAuth token is active in this
              local environment.
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#F4F6FF] p-4 text-xs text-[#101B4D]">
          <p className="font-bold mb-1.5">Missing Access Requirements for Live MCP Execution:</p>
          <ul className="list-disc pl-5 space-y-1 text-[#5B6485]">
            {mcp.missingRequirements.map((req) => (
              <li key={req}>{req}</li>
            ))}
          </ul>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {mcp.tools.map((tool) => (
            <div
              key={tool.toolName}
              className="rounded-2xl border border-[#E6ECFF] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <code className="rounded-lg bg-[#101B4D] px-2.5 py-1 text-xs font-bold text-white">
                  {tool.toolName}
                </code>
                <span className="rounded-full bg-[#F4F6FF] px-2.5 py-0.5 text-[10px] font-bold text-[#1645D8]">
                  {tool.status === "simulated_adapter"
                    ? "Simulated in Prototype"
                    : "Planned (OAuth Required)"}
                </span>
              </div>
              <p className="text-xs text-[#5B6485]">{tool.purpose}</p>
              <p className="text-xs font-semibold text-[#101B4D]">
                Campus Layer: {tool.food4CampusMapping}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Business Impact Framework */}
      <section className="rounded-3xl border border-[#DCE2F7] bg-white p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center gap-2">
          <TrendingUp size={20} className="text-[#1645D8]" />
          <div>
            <h2 className="text-xl font-extrabold text-[#101B4D]">
              Swiggy Business Value &amp; Single-Campus Pilot Model
            </h2>
            <p className="text-xs text-[#5B6485]">
              Strictly separates observed facts, prototype capabilities, pilot assumptions, and
              future targets.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-[#E6ECFF] bg-[#F4F6FF]/50 p-4 space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1645D8]">
              1. Actual Observed
            </h3>
            <ul className="space-y-1.5 text-xs text-[#101B4D]">
              <li className="flex gap-1.5">
                <CheckCircle2 size={14} className="shrink-0 text-green-600 mt-0.5" />
                <span>4-app full-stack platform running (API, Web, Customer, Delivery)</span>
              </li>
              <li className="flex gap-1.5">
                <CheckCircle2 size={14} className="shrink-0 text-green-600 mt-0.5" />
                <span>
                  Primary research responses collected:{" "}
                  <strong>{surveyCount ?? "—"}</strong>
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E6ECFF] bg-[#F4F6FF]/50 p-4 space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#1645D8]">
              2. Prototype Capabilities
            </h3>
            <ul className="space-y-1.5 text-xs text-[#101B4D]">
              <li>• Campus hub &amp; pickup-point routing</li>
              <li>• Under ₹99 / ₹149 affordability filters</li>
              <li>• Shareable Campus Group Order cart &amp; split fee</li>
              <li>• Simulated AI meal recommender</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E6ECFF] bg-[#FFF8F3] p-4 space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#FF8A3D]">
              3. Pilot Assumptions
            </h3>
            <ul className="space-y-1.5 text-xs text-[#101B4D]">
              <li>• 1 pilot residential campus (~3,500–5,000 students)</li>
              <li>• 8–12 nearby budget &amp; campus-popular outlets</li>
              <li>• 4 fixed campus gate / hostel pickup hubs</li>
              <li>• Batched group drops reduce last-mile cost per student</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-[#E6ECFF] bg-[#F4F6FF]/50 p-4 space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#101B4D]">
              4. Future Pilot Targets (Goals)
            </h3>
            <ul className="space-y-1.5 text-xs text-[#5B6485]">
              <li>• Higher order frequency via lower per-student delivery cost</li>
              <li>• Higher AOV via batched group orders</li>
              <li>• Faster rider turnaround at fixed campus gates</li>
              <li>• Long-term student habit retention post-graduation</li>
            </ul>
          </div>
        </div>

        <div className="rounded-2xl bg-[#101B4D] p-5 text-white flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Layers size={20} className="text-[#FF8A3D]" />
            <div>
              <p className="text-sm font-bold">Why Swiggy Should Build This</p>
              <p className="text-xs text-white/80">
                Winning students in college builds a 4-year daily habit that carries directly into
                high-LTV young-professional cohorts.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
