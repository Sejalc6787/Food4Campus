"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, AlertTriangle, CheckCircle2, Database, RefreshCw } from "lucide-react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button } from "@/components/ui";
import { ApiError, api } from "@/lib/api/client";

type ReadinessCheck = {
  status: "ok" | "warn" | "error";
  message: string;
  latencyMs?: number;
};

type ReadinessResponse = {
  success: boolean;
  data: {
    status: "ready" | "not_ready";
    uptimeSeconds: number;
    environment: string;
    apiPrefix: string;
    checkedAt: string;
    latencyMs: number;
    checks: Record<string, ReadinessCheck>;
  };
};

const checkIcons: Record<string, React.ReactNode> = {
  api: <Activity size={18} />,
  database: <Database size={18} />,
  env: <Activity size={18} />,
  realtime: <Activity size={18} />,
};

export default function AdminSystemPage() {
  const [readiness, setReadiness] = useState<ReadinessResponse["data"] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const loadReadiness = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await api.get<ReadinessResponse>("/system/readiness");
      setReadiness(response.data);
    } catch (err) {
      if (err instanceof ApiError) {
        const response = err.data as Partial<ReadinessResponse> | undefined;
        setReadiness(response?.data ?? null);
      } else {
        setReadiness(null);
      }
      setError(err instanceof Error ? err.message : "Failed to load system readiness");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReadiness();
  }, []);

  const checks = useMemo(() => Object.entries(readiness?.checks ?? {}), [readiness]);
  const isReady = readiness?.status === "ready";

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="System" subtitle="Health and readiness checks" />
      <div className="p-6 space-y-6">
        <PageHeader
          title="System Status"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "System Status" }]}
          actions={
            <Button onClick={loadReadiness} disabled={isLoading}>
              <RefreshCw size={16} className={isLoading ? "animate-spin" : ""} />
              Refresh
            </Button>
          }
        />

        <section className="rounded-lg border border-border-light bg-surface-light p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${isReady ? "bg-green-100 text-green-700" : "bg-danger/10 text-danger"}`}>
                {isReady ? <CheckCircle2 size={22} /> : <AlertTriangle size={22} />}
              </div>
              <div>
                <p className="text-sm font-semibold text-text-secondary">Current readiness</p>
                <h2 className="text-xl font-bold">{isReady ? "Ready" : error ? "Unavailable" : "Not ready"}</h2>
              </div>
            </div>
            {readiness && (
              <div className="grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
                <Meta label="Environment" value={readiness.environment} />
                <Meta label="API Prefix" value={readiness.apiPrefix} />
                <Meta label="Latency" value={`${readiness.latencyMs}ms`} />
                <Meta label="Uptime" value={formatUptime(readiness.uptimeSeconds)} />
              </div>
            )}
          </div>
          {error && <p className="mt-4 rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
        </section>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {isLoading && checks.length === 0
            ? Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-36 rounded-lg bg-border-light/40 animate-pulse" />
              ))
            : checks.map(([key, check]) => <CheckCard key={key} name={key} check={check} />)}
        </section>
      </div>
    </div>
  );
}

function CheckCard({ name, check }: { name: string; check: ReadinessCheck }) {
  const isOk = check.status === "ok";
  const isWarn = check.status === "warn";
  return (
    <div className="rounded-lg border border-border-light bg-surface-light p-4">
      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${isOk ? "bg-green-100 text-green-700" : isWarn ? "bg-amber-100 text-amber-700" : "bg-danger/10 text-danger"}`}>
          {checkIcons[name] ?? <Activity size={18} />}
        </div>
        <span className={`rounded-full px-2 py-1 text-[11px] font-bold uppercase ${isOk ? "bg-green-100 text-green-700" : isWarn ? "bg-amber-100 text-amber-700" : "bg-danger/10 text-danger"}`}>
          {check.status}
        </span>
      </div>
      <h3 className="mt-4 text-sm font-bold capitalize">{name.replace(/_/g, " ")}</h3>
      <p className="mt-1 min-h-10 text-sm text-text-secondary">{check.message}</p>
      {typeof check.latencyMs === "number" && (
        <p className="mt-3 text-xs font-semibold text-text-secondary">{check.latencyMs}ms</p>
      )}
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-text-secondary">{label}</p>
      <p className="font-semibold">{value}</p>
    </div>
  );
}

function formatUptime(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}
