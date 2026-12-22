"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { ArrowRight, ClipboardList, Download } from "lucide-react";

interface ResearchResponse {
  id: string;
  submittedAt: string;
  campus: string;
  studentYear: string;
  orderingFrequency: string;
  typicalBudget: string;
  topPainPoints: string[];
  groupOrderingInterest: string;
  preferredImprovement: string;
  willingnessToUse: string;
  notes?: string;
}

const PAIN_POINTS = [
  "High delivery fees on small orders",
  "Hostel/campus gate pickup confusion",
  "Hard to find meals under ₹100",
  "Coordinating group orders with friends",
  "Late-night food unavailability",
];

export default function CampusResearchPage() {
  const [responses, setResponses] = useState<ResearchResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submittedMsg, setSubmittedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [campus, setCampus] = useState("");
  const [studentYear, setStudentYear] = useState("Undergraduate (2nd–3rd Year)");
  const [orderingFrequency, setOrderingFrequency] = useState("3–5 times a week");
  const [typicalBudget, setTypicalBudget] = useState("₹80 – ₹150");
  const [topPainPoints, setTopPainPoints] = useState<string[]>([]);
  const [groupOrderingInterest, setGroupOrderingInterest] = useState("Very interested");
  const [preferredImprovement, setPreferredImprovement] = useState("Split-delivery group orders");
  const [willingnessToUse, setWillingnessToUse] = useState("Yes, definitely");
  const [notes, setNotes] = useState("");

  const loadResponses = async () => {
    try {
      const res = await fetch("/api/research");
      const json = await res.json();
      setResponses(Array.isArray(json.responses) ? json.responses : []);
    } catch {
      setResponses([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResponses();
  }, []);

  const togglePainPoint = (pt: string) => {
    setTopPainPoints((prev) =>
      prev.includes(pt) ? prev.filter((x) => x !== pt) : [...prev, pt]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmittedMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campus,
          studentYear,
          orderingFrequency,
          typicalBudget,
          topPainPoints,
          groupOrderingInterest,
          preferredImprovement,
          willingnessToUse,
          notes,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.message || "Failed to submit survey.");
      } else {
        setSubmittedMsg("Response recorded! Live analytics updated.");
        setCampus("");
        setTopPainPoints([]);
        setNotes("");
        await loadResponses();
      }
    } catch {
      setErrorMsg("Network error while submitting survey.");
    } finally {
      setSubmitting(false);
    }
  };

  const downloadCsv = () => {
    if (responses.length === 0) return;
    const headers = [
      "id",
      "submittedAt",
      "campus",
      "studentYear",
      "orderingFrequency",
      "typicalBudget",
      "topPainPoints",
      "groupOrderingInterest",
      "preferredImprovement",
      "willingnessToUse",
      "notes",
    ];
    const escape = (val: string) => `"${val.replace(/"/g, '""')}"`;
    const rows = responses.map((r) =>
      [
        r.id,
        r.submittedAt,
        r.campus,
        r.studentYear,
        r.orderingFrequency,
        r.typicalBudget,
        r.topPainPoints.join("; "),
        r.groupOrderingInterest,
        r.preferredImprovement,
        r.willingnessToUse,
        r.notes || "",
      ]
        .map((v) => escape(String(v)))
        .join(",")
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `food4campus-research-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const budgetChartData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of responses) {
      counts.set(r.typicalBudget, (counts.get(r.typicalBudget) || 0) + 1);
    }
    return Array.from(counts.entries()).map(([name, count]) => ({ name, count }));
  }, [responses]);

  const painPointChartData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of responses) {
      for (const p of r.topPainPoints) {
        counts.set(p, (counts.get(p) || 0) + 1);
      }
    }
    return Array.from(counts.entries()).map(([name, count]) => ({
      name: name.length > 26 ? `${name.slice(0, 24)}…` : name,
      count,
    }));
  }, [responses]);

  return (
    <div className="space-y-8">
      <section className="rounded-3xl bg-white border border-[#DCE2F7] p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F4F6FF] px-3 py-1 text-xs font-bold text-[#1645D8]">
              <ClipboardList size={14} /> Primary Campus Validation
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-[#101B4D] sm:text-3xl">
              Student Food Habits &amp; Pain Points Survey
            </h1>
            <p className="mt-1 text-sm text-[#5B6485]">
              Collects genuine campus responses only. No synthetic or fabricated survey results are
              ever pre-seeded.
            </p>
          </div>
          <button
            type="button"
            disabled={responses.length === 0}
            onClick={downloadCsv}
            className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[#DCE2F7] bg-[#F4F6FF] px-4 py-2.5 text-xs font-bold text-[#101B4D] hover:bg-[#1645D8] hover:text-white disabled:opacity-45"
          >
            <Download size={15} />
            Download CSV ({responses.length})
          </button>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* Survey Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-[#DCE2F7] bg-white p-6 shadow-xs space-y-4"
        >
          <h2 className="text-lg font-bold text-[#101B4D]">Submit Student Response</h2>

          {errorMsg && (
            <div className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {errorMsg}
            </div>
          )}
          {submittedMsg && (
            <div className="rounded-xl bg-green-50 px-3.5 py-2.5 text-xs font-semibold text-green-700">
              {submittedMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#101B4D] mb-1">
                College / Campus Name *
              </label>
              <input
                type="text"
                required
                value={campus}
                onChange={(e) => setCampus(e.target.value)}
                placeholder="e.g. MANIT Bhopal"
                className="h-10 w-full rounded-xl border border-[#DCE2F7] px-3 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101B4D] mb-1">
                Student Profile *
              </label>
              <select
                value={studentYear}
                onChange={(e) => setStudentYear(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#DCE2F7] px-3 text-sm"
              >
                <option>Undergraduate (1st Year)</option>
                <option>Undergraduate (2nd–3rd Year)</option>
                <option>Final Year / Postgrad</option>
                <option>Hostel Resident</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#101B4D] mb-1">
                Ordering Frequency *
              </label>
              <select
                value={orderingFrequency}
                onChange={(e) => setOrderingFrequency(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#DCE2F7] px-3 text-sm"
              >
                <option>Daily</option>
                <option>3–5 times a week</option>
                <option>1–2 times a week</option>
                <option>A few times a month</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101B4D] mb-1">
                Typical Meal Budget *
              </label>
              <select
                value={typicalBudget}
                onChange={(e) => setTypicalBudget(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#DCE2F7] px-3 text-sm"
              >
                <option>Under ₹80</option>
                <option>₹80 – ₹150</option>
                <option>₹150 – ₹250</option>
                <option>₹250+</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101B4D] mb-2">
              Biggest Campus Food Pain Points
            </label>
            <div className="flex flex-wrap gap-2">
              {PAIN_POINTS.map((pt) => {
                const active = topPainPoints.includes(pt);
                return (
                  <button
                    key={pt}
                    type="button"
                    onClick={() => togglePainPoint(pt)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-[#1645D8] bg-[#1645D8] text-white"
                        : "border-[#DCE2F7] bg-[#F4F6FF] text-[#101B4D]"
                    }`}
                  >
                    {pt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#101B4D] mb-1">
                Interest in Group Ordering
              </label>
              <select
                value={groupOrderingInterest}
                onChange={(e) => setGroupOrderingInterest(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#DCE2F7] px-3 text-sm"
              >
                <option>Very interested</option>
                <option>Somewhat interested</option>
                <option>Neutral</option>
                <option>Not interested</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#101B4D] mb-1">
                Would You Use Food4Campus?
              </label>
              <select
                value={willingnessToUse}
                onChange={(e) => setWillingnessToUse(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#DCE2F7] px-3 text-sm"
              >
                <option>Yes, definitely</option>
                <option>Probably yes</option>
                <option>Not sure</option>
                <option>No</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101B4D] mb-1">
              Most Desired Improvement
            </label>
            <input
              type="text"
              value={preferredImprovement}
              onChange={(e) => setPreferredImprovement(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#DCE2F7] px-3 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#101B4D] mb-1">
              Additional Comments (Optional)
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Share hostel pickup or budget feedback..."
              className="w-full rounded-xl border border-[#DCE2F7] p-3 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#1645D8] py-3 text-sm font-bold text-white hover:bg-[#101B4D] disabled:opacity-50"
          >
            <ArrowRight size={15} />
            {submitting ? "Submitting..." : "Submit Survey Response"}
          </button>
        </form>

        {/* Live Analytics */}
        <div className="rounded-2xl border border-[#DCE2F7] bg-white p-6 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#101B4D]">Live Research Analytics</h2>
            <span className="rounded-full bg-[#F4F6FF] px-3 py-1 text-xs font-bold text-[#1645D8]">
              {responses.length} Collected
            </span>
          </div>

          {loading ? (
            <p className="text-sm text-[#5B6485]">Loading survey responses...</p>
          ) : responses.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#DCE2F7] bg-[#F4F6FF]/60 p-8 text-center space-y-2">
              <p className="text-base font-bold text-[#101B4D]">
                Awaiting Genuine Student Responses
              </p>
              <p className="text-xs text-[#5B6485] max-w-sm mx-auto">
                No fabricated responses are pre-loaded. Share this survey with students on your
                campus or submit a real response on the left to populate live charts and CSV
                exports.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5B6485] mb-3">
                  Typical Student Meal Budget
                </h3>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={budgetChartData}>
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#1645D8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {painPointChartData.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#5B6485] mb-3">
                    Reported Pain Points
                  </h3>
                  <div className="h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={painPointChartData}>
                        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#FF8A3D" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              <div className="space-y-2 border-t border-[#EAEEF9] pt-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5B6485]">
                  Recent Responses
                </h3>
                <div className="max-h-48 space-y-2 overflow-y-auto">
                  {responses.slice(0, 6).map((r) => (
                    <div
                      key={r.id}
                      className="rounded-xl bg-[#F4F6FF]/60 p-3 text-xs text-[#101B4D]"
                    >
                      <p className="font-bold">
                        {r.campus} • {r.studentYear}
                      </p>
                      <p className="text-[#5B6485]">
                        Budget: {r.typicalBudget} | Freq: {r.orderingFrequency} | Willingness:{" "}
                        {r.willingnessToUse}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
