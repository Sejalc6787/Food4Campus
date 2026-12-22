"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button } from "@/components/ui";
import { api } from "@/lib/api/client";
import { toast } from "sonner";

type Field = {
  name: string;
  label: string;
  type?: "text" | "number" | "textarea" | "select";
  options?: Array<{ label: string; value: string }>;
};

type RowAction = {
  label: string;
  method?: "PATCH" | "POST" | "DELETE";
  path: (row: Record<string, any>) => string;
  body?: (row: Record<string, any>) => Record<string, any>;
};

interface ResourcePageProps {
  title: string;
  breadcrumbsLabel: string;
  loadPath: string;
  dataKey: string;
  columns: Array<{ key: string; label: string }>;
  createPath?: string;
  createFields?: Field[];
  rowActions?: RowAction[];
  autoRefreshMs?: number;
}

function getNested(row: Record<string, any>, key: string): unknown {
  return key.split(".").reduce<unknown>((value, part) => {
    if (!value || typeof value !== "object") return undefined;
    return (value as Record<string, unknown>)[part];
  }, row);
}

function formatValue(value: unknown): string {
  if (value == null) return "-";
  if (value instanceof Date) return value.toLocaleString();
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
    return new Date(value).toLocaleString();
  }
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export function StackFoodResourcePage({
  title,
  breadcrumbsLabel,
  loadPath,
  dataKey,
  columns,
  createPath,
  createFields = [],
  rowActions = [],
  autoRefreshMs = 10000,
}: ResourcePageProps) {
  const [rows, setRows] = useState<Array<Record<string, any>>>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get<any>(loadPath);
      setRows(res.data?.[dataKey] || []);
    } catch {
      toast.error(`Failed to load ${title}`);
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [loadPath]);

  useEffect(() => {
    if (!autoRefreshMs) return;
    const timer = window.setInterval(() => {
      api.get<any>(loadPath)
        .then((res) => setRows(res.data?.[dataKey] || []))
        .catch(() => undefined);
    }, autoRefreshMs);
    return () => window.clearInterval(timer);
  }, [autoRefreshMs, dataKey, loadPath]);

  const submit = async () => {
    if (!createPath) return;
    setSaving(true);
    try {
      await api.post(createPath, form);
      toast.success(`${title} saved`);
      setForm({});
      setShowForm(false);
      await load();
    } catch (error: any) {
      toast.error(error?.message || `Failed to save ${title}`);
    } finally {
      setSaving(false);
    }
  };

  const runAction = async (action: RowAction, row: Record<string, any>) => {
    try {
      const method = action.method || "PATCH";
      const path = action.path(row);
      const body = action.body ? action.body(row) : {};
      if (method === "POST") await api.post(path, body);
      if (method === "PATCH") await api.patch(path, body);
      if (method === "DELETE") await api.delete(path);
      toast.success(`${action.label} complete`);
      await load();
    } catch (error: any) {
      toast.error(error?.message || `${action.label} failed`);
    }
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title={title} />
      <div className="p-6">
        <PageHeader
          title={title}
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: breadcrumbsLabel }]}
          actions={
            createPath ? (
              <Button size="sm" onClick={() => setShowForm((value) => !value)}>
                {showForm ? "Close" : "Add New"}
              </Button>
            ) : undefined
          }
        />

        {showForm && (
          <section className="mb-6 rounded-xl border border-border-light bg-surface-light p-5">
            <div className="grid gap-3 md:grid-cols-3">
              {createFields.map((field) => {
                if (field.type === "textarea") {
                  return (
                    <textarea
                      key={field.name}
                      className="min-h-[88px] rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary"
                      placeholder={field.label}
                      value={form[field.name] || ""}
                      onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                    />
                  );
                }
                if (field.type === "select") {
                  return (
                    <select
                      key={field.name}
                      className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary"
                      value={form[field.name] || ""}
                      onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                    >
                      <option value="">{field.label}</option>
                      {(field.options || []).map((option) => (
                        <option key={option.value} value={option.value}>{option.label}</option>
                      ))}
                    </select>
                  );
                }
                return (
                  <input
                    key={field.name}
                    type={field.type || "text"}
                    className="rounded-lg border border-border-light px-3 py-2 text-sm outline-none focus:border-primary"
                    placeholder={field.label}
                    value={form[field.name] || ""}
                    onChange={(event) => setForm({ ...form, [field.name]: event.target.value })}
                  />
                );
              })}
            </div>
            <div className="mt-4 flex justify-end">
              <Button size="sm" isLoading={saving} onClick={submit}>Save</Button>
            </div>
          </section>
        )}

        <div className="overflow-hidden rounded-xl border border-border-light bg-surface-light">
          <table className="w-full text-left text-sm">
            <thead className="bg-bg-light text-xs uppercase text-text-secondary">
              <tr>
                {columns.map((column) => <th key={column.key} className="px-4 py-3">{column.label}</th>)}
                {rowActions.length > 0 && <th className="px-4 py-3 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-border-light">
              {loading ? (
                <tr><td className="px-4 py-8 text-center text-text-secondary" colSpan={columns.length + 1}>Loading...</td></tr>
              ) : rows.length === 0 ? (
                <tr><td className="px-4 py-8 text-center text-text-secondary" colSpan={columns.length + 1}>No records found</td></tr>
              ) : rows.map((row) => (
                <tr key={row.id || JSON.stringify(row)}>
                  {columns.map((column) => (
                    <td key={column.key} className="max-w-[280px] truncate px-4 py-3">
                      {formatValue(getNested(row, column.key))}
                    </td>
                  ))}
                  {rowActions.length > 0 && (
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {rowActions.map((action) => (
                          <button
                            key={action.label}
                            className="text-xs font-semibold text-primary hover:underline"
                            onClick={() => runAction(action, row)}
                          >
                            {action.label}
                          </button>
                        ))}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
