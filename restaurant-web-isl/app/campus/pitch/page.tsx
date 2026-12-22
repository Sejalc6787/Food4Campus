"use client";

import { useState } from "react";
import { BarChart3, ChevronLeft, ChevronRight } from "lucide-react";

const SLIDES = [
  {
    number: "01",
    title: "Campus Insight — The Unmet Student Need",
    subtitle: "Why current food delivery breaks down inside Indian college campuses",
    points: [
      "Small-ticket student meals (₹70–₹130) become unaffordable when individual delivery & platform fees add 30–45%.",
      "Hostel & academic-block gates cause last-mile confusion, rider wait times, and missed calls.",
      "Students frequently order in hostel groups via WhatsApp + manual UPI splits — fragmented and high-friction.",
      "Primary research validation is actively collected via /campus/research (awaiting full campus survey batch; no fabricated stats).",
    ],
  },
  {
    number: "02",
    title: "Proposed Solution — Food4Campus × Swiggy",
    subtitle: "The Campus Food Experience Platform (Complementary Experience Layer)",
    points: [
      "Tagline: One Campus. Every Craving. Smarter Food Experiences.",
      "Campus-First Discovery: Under-₹99 / ₹149 student collections, late-night picks, and simulated AI meal finder.",
      "Campus Group Ordering: Shared hostel cart with invite link, automatic split-delivery fee, and single campus-gate drop.",
      "Swiggy Food MCP Architecture: Integration-ready adapter mapping search_restaurants, search_menu, get_food_cart & coupons.",
    ],
  },
  {
    number: "03",
    title: "User Journey & Functional Prototype",
    subtitle: "End-to-end 8-step student flow built on Food4Campus production infrastructure",
    points: [
      "1–2. Student selects Campus Hub (e.g. MANIT Bhopal) & Hostel/Library Pickup Point (/campus).",
      "3–4. Discovers affordable meals or uses AI Meal Finder and adds items to cart.",
      "5. Starts a Group Order (/campus/group-order), shares invite code, and friends add items to one batched cart.",
      "6–8. Completes demo checkout, tracks Smart Campus Fulfilment stages, and submits experience rating.",
    ],
  },
  {
    number: "04",
    title: "Business Impact for Swiggy",
    subtitle: "Unlocking student frequency, batched AOV, and 4-year habit retention",
    points: [
      "Student Acquisition & Retention: Capturing college users early creates multi-year LTV as they graduate into urban professionals.",
      "Higher AOV via Group Orders: Combining 3–4 hostel meals into one order raises basket size while lowering per-student delivery cost.",
      "Delivery Efficiency: Standardized campus pickup hubs reduce rider idle time at college gates.",
      "Metric Discipline: Separates actual observed prototype capabilities from pilot assumptions and future targets.",
    ],
  },
  {
    number: "05",
    title: "Execution Plan — Single-Campus Pilot",
    subtitle: "Low-risk rollout at 1 residential campus before national scaling",
    points: [
      "Phase 1 (Weeks 1–2): Launch 1-campus pilot (3,500–5,000 students), 8–12 nearby outlets, 4 fixed pickup hubs.",
      "Phase 2 (Weeks 3–4): Connect live Swiggy Food MCP (OAuth 2.1 PKCE) for real-time menu, cart & coupon sync.",
      "Success Metrics (Targets): Group order adoption %, repeat weekly orders/student, average rider gate wait time, and NPS.",
      "Key Risks & Mitigations: Hostel gate restrictions (fixed drop desks), low-margin baskets (batched group minimums).",
    ],
  },
];

export default function CampusPitchPage() {
  const [idx, setIdx] = useState(0);
  const slide = SLIDES[idx];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 size={20} className="text-[#1645D8]" />
          <h1 className="text-xl font-extrabold text-[#101B4D]">
            Swiggy Food for Thought 2.0 — 5-Slide Pitch Deck
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={idx === 0}
            onClick={() => setIdx((i) => Math.max(0, i - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-[#DCE2F7] bg-white px-3 py-1.5 text-xs font-bold text-[#101B4D] disabled:opacity-40"
          >
            <ChevronLeft size={15} /> Prev
          </button>
          <span className="text-xs font-bold text-[#5B6485]">
            Slide {idx + 1} / {SLIDES.length}
          </span>
          <button
            type="button"
            disabled={idx === SLIDES.length - 1}
            onClick={() => setIdx((i) => Math.min(SLIDES.length - 1, i + 1))}
            className="inline-flex items-center gap-1 rounded-xl bg-[#1645D8] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40"
          >
            Next <ChevronRight size={15} />
          </button>
        </div>
      </div>

      <div className="rounded-3xl bg-gradient-to-br from-[#101B4D] via-[#1645D8] to-[#1D51E6] p-8 text-white shadow-xl sm:p-12 min-h-[380px] flex flex-col justify-between">
        <div>
          <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-[#FFD2B8] mb-4">
            SLIDE {slide.number}
          </span>
          <h2 className="text-2xl font-extrabold sm:text-4xl">{slide.title}</h2>
          <p className="mt-2 text-sm text-white/80 sm:text-base">{slide.subtitle}</p>
        </div>

        <ul className="mt-8 space-y-3">
          {slide.points.map((pt) => (
            <li
              key={pt}
              className="rounded-2xl bg-white/10 backdrop-blur-xs border border-white/15 px-4 py-3 text-sm text-white/95"
            >
              {pt}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-wrap gap-2">
        {SLIDES.map((s, i) => (
          <button
            key={s.number}
            type="button"
            onClick={() => setIdx(i)}
            className={`rounded-xl px-3.5 py-2 text-xs font-bold ${
              i === idx
                ? "bg-[#1645D8] text-white"
                : "bg-white border border-[#DCE2F7] text-[#101B4D]"
            }`}
          >
            {s.number}. {s.title.split("—")[0].trim()}
          </button>
        ))}
      </div>
    </div>
  );
}
