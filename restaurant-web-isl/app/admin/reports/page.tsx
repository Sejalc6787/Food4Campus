"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Badge, Button, Input, Select } from "@/components/ui";
import { api } from "@/lib/api/client";
import { toast } from "sonner";
import {
  Calendar,
  Download,
  FileSpreadsheet,
  FileText,
  Lightbulb,
  MapPin,
  Store,
  TrendingUp,
  Users,
} from "lucide-react";

const REPORT_TYPES = [
  { value: "revenue", label: "Revenue Report" },
  { value: "orders", label: "Orders Report" },
  { value: "customers", label: "Customer Report" },
  { value: "menu-performance", label: "Menu Performance" },
  { value: "delivery", label: "Delivery Report" },
  { value: "staff", label: "Staff Performance" },
  { value: "refunds", label: "Refunds Report" },
];

interface OutletOption {
  id: string;
  name: string;
  city?: string;
}

interface ReportSummary {
  totalOrders: number;
  paidOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  activeOrders: number;
  totalRevenue: number;
  avgOrderValue: number;
  totalCustomers: number;
  totalCustomerAccounts: number;
  activeRestaurants: number;
  refundedOrders: number;
}

interface ReportTrendPoint {
  date: string;
  orders: number;
  revenue: number;
  averageOrderValue: number;
  customers: number;
}

interface ReportStatusPoint {
  status: string;
  count: number;
  revenue: number;
}

interface ReportTopItem {
  name: string;
  quantity: number;
  orders: number;
  revenue: number;
}

interface ReportTopRestaurant {
  id: string;
  name: string;
  orders: number;
  revenue: number;
  avgOrderValue: number;
}

interface ReportPaymentMethodPoint {
  method: string;
  orders: number;
  revenue: number;
}

interface ReportCustomerInsights {
  newCustomers: number;
  repeatCustomers: number;
  repeatRate: number;
}

interface ReportInsight {
  title: string;
  description: string;
  tone: "positive" | "neutral" | "warning";
}

interface DetailedReport {
  type: string;
  reportName: string;
  generatedAt: string;
  filters: {
    startDate: string | null;
    endDate: string | null;
    restaurantId: string | null;
    restaurantName: string | null;
    city?: string | null;
  };
  summary: ReportSummary;
  dailyPerformance: ReportTrendPoint[];
  ordersByStatus: ReportStatusPoint[];
  topItems: ReportTopItem[];
  topRestaurants: ReportTopRestaurant[];
  paymentMethods: ReportPaymentMethodPoint[];
  customerInsights: ReportCustomerInsights;
  highlights: string[];
  insights: ReportInsight[];
}

interface ReportResponse {
  data: DetailedReport;
}

interface RestaurantsResponse {
  data: OutletOption[] | { restaurants?: OutletOption[] };
}

function extractCities(outlets: OutletOption[]): string[] {
  const cities = new Set<string>();
  outlets.forEach((o) => {
    if (o.city) cities.add(o.city);
  });
  return Array.from(cities).sort();
}

function formatCurrency(value: number): string {
  return `Rs ${Math.round(value).toLocaleString("en-IN")}`;
}

function buildDownloadQuery(report: DetailedReport, format: "csv" | "pdf"): string {
  const params = new URLSearchParams({
    type: report.type,
    format,
  });

  if (report.filters.startDate) params.set("startDate", report.filters.startDate);
  if (report.filters.endDate) params.set("endDate", report.filters.endDate);
  if (report.filters.restaurantId) params.set("restaurantId", report.filters.restaurantId);
  if (report.filters.city) params.set("city", report.filters.city);

  return params.toString();
}

function getBadgeVariant(tone: ReportInsight["tone"]): "success" | "warning" | "info" {
  switch (tone) {
    case "positive":
      return "success";
    case "warning":
      return "warning";
    default:
      return "info";
  }
}

function extractOutlets(payload: RestaurantsResponse["data"]): OutletOption[] {
  if (Array.isArray(payload)) return payload;
  return Array.isArray(payload.restaurants) ? payload.restaurants : [];
}

export default function AdminReportsPage() {
  const [reportType, setReportType] = useState("revenue");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [restaurantFilter, setRestaurantFilter] = useState("ALL");
  const [cityFilter, setCityFilter] = useState("ALL");
  const [outlets, setOutlets] = useState<OutletOption[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [reports, setReports] = useState<DetailedReport[]>([]);
  const [activeExportKey, setActiveExportKey] = useState<string | null>(null);

  const cities = extractCities(outlets);
  const filteredOutlets = cityFilter === "ALL" ? outlets : outlets.filter((o) => o.city === cityFilter);

  useEffect(() => {
    const loadOutlets = async () => {
      try {
        const res = await api.get<RestaurantsResponse>("/admin/restaurants");
        setOutlets(extractOutlets(res.data));
      } catch (err) {
        console.error("Failed to load outlets:", err);
      }
    };

    loadOutlets();
  }, []);

  const handleGenerate = async () => {
    if (!startDate || !endDate) {
      toast.error("Please select date range");
      return;
    }

    setIsGenerating(true);
    try {
      // When city filter active but no specific restaurant, generate per-restaurant for that city
      const targetRestaurantId = restaurantFilter !== "ALL" ? restaurantFilter : undefined;

      const res = await api.post<ReportResponse>("/admin/reports/generate", {
        type: reportType,
        startDate,
        endDate,
        restaurantId: targetRestaurantId,
        city: cityFilter !== "ALL" ? cityFilter : undefined,
      });

      // Tag report with city filter info for display
      const taggedReport: DetailedReport = {
        ...res.data,
        filters: {
          ...res.data.filters,
          city: cityFilter !== "ALL" ? cityFilter : null,
        },
      };

      toast.success("Detailed report generated successfully");
      setReports((prev) => [taggedReport, ...prev]);
    } catch (err) {
      console.error("Failed to generate report:", err);
      toast.error("Failed to generate report");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleExport = async (report: DetailedReport, format: "csv" | "pdf") => {
    const exportKey = `${report.generatedAt}-${format}`;
    setActiveExportKey(exportKey);

    try {
      const response = await api.get<Blob>(`/admin/reports/export?${buildDownloadQuery(report, format)}`, {
        responseType: "blob",
      });

      const blob = response;
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `${report.type}-report-${report.filters.startDate ?? "all"}-${report.filters.endDate ?? "today"}.${format}`,
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success(`${format.toUpperCase()} export downloaded`);
    } catch (err) {
      console.error(`Failed to export ${format}:`, err);
      toast.error(`Failed to export ${format.toUpperCase()}`);
    } finally {
      setActiveExportKey(null);
    }
  };

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Reports" />
      <div className="p-6">
        <PageHeader
          title="Report Generation"
          description="Generate richer business reports and export them in CSV or PDF format."
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Reports" }]}
        />

        <div className="grid gap-6 xl:grid-cols-[360px_minmax(0,1fr)]">
          <section className="bg-surface-light rounded-2xl border border-border-light p-6 h-fit">
            <h2 className="font-bold text-base mb-4 flex items-center gap-2">
              <FileText size={18} />
              Generate Report
            </h2>

            <div className="space-y-4">
              <Select
                label="Report Type"
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                options={REPORT_TYPES}
              />
              <Select
                label="City"
                value={cityFilter}
                onChange={(e) => {
                  setCityFilter(e.target.value);
                  setRestaurantFilter("ALL");
                }}
                options={[
                  { value: "ALL", label: "All Cities" },
                  ...cities.map((city) => ({ value: city, label: city })),
                ]}
              />
              <Select
                label="Restaurant"
                value={restaurantFilter}
                onChange={(e) => setRestaurantFilter(e.target.value)}
                options={[
                  { value: "ALL", label: cityFilter !== "ALL" ? `All in ${cityFilter}` : "All Restaurants" },
                  ...filteredOutlets.map((outlet) => ({ value: outlet.id, label: outlet.name })),
                ]}
              />
              <Input label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <Input label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
            </div>

            <div className="mt-5 space-y-3">
              <div className="rounded-xl bg-primary/5 border border-primary/10 p-4">
                <p className="text-sm font-semibold text-text-primary mb-1">What you’ll get</p>
                <p className="text-sm text-text-secondary">
                  Summary metrics, daily trend, status breakdown, top items, outlet performance, customer insights, and
                  ready-to-download CSV/PDF files.
                </p>
              </div>

              <Button isLoading={isGenerating} icon={<Download size={16} />} onClick={handleGenerate} className="w-full">
                Generate Detailed Report
              </Button>
            </div>
          </section>

          <section className="bg-surface-light rounded-[2rem] border border-border-light p-8">
            <h2 className="text-4xl font-bold tracking-tight mb-6">Recent Reports</h2>

            {reports.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border-light bg-bg-light/70 px-6 py-12 text-center">
                <p className="text-base font-semibold text-text-primary mb-2">No reports generated yet</p>
                <p className="text-sm text-text-secondary">
                  Generate a report from the left panel to see detailed business insights here.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {reports.map((report) => {
                  const csvLoading = activeExportKey === `${report.generatedAt}-csv`;
                  const pdfLoading = activeExportKey === `${report.generatedAt}-pdf`;

                  return (
                    <article key={`${report.generatedAt}-${report.type}`} className="rounded-[1.75rem] border border-border-light bg-white p-6">
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex items-start gap-4">
                          <div className="w-16 h-16 rounded-3xl bg-primary/10 flex items-center justify-center shrink-0">
                            <FileText size={28} className="text-primary" />
                          </div>

                          <div>
                            <div className="flex flex-wrap items-center gap-3 mb-2">
                              <h3 className="text-2xl font-semibold">{report.reportName}</h3>
                              <Badge variant="success" size="md">Ready</Badge>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-sm text-text-secondary">
                              <span className="inline-flex items-center gap-2">
                                <Calendar size={14} />
                                {report.filters.startDate ?? "All time"} to {report.filters.endDate ?? "Today"}
                              </span>
                              <span>
                                {new Date(report.generatedAt).toLocaleString("en-IN")}
                              </span>
                              {report.filters.city && (
                                <span className="inline-flex items-center gap-1">
                                  <MapPin size={14} />
                                  {report.filters.city}
                                </span>
                              )}
                              <span>
                                {report.filters.restaurantName ?? "All Restaurants"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            icon={<FileSpreadsheet size={16} />}
                            isLoading={csvLoading}
                            onClick={() => handleExport(report, "csv")}
                          >
                            Export CSV
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            icon={<Download size={16} />}
                            isLoading={pdfLoading}
                            onClick={() => handleExport(report, "pdf")}
                          >
                            Export PDF
                          </Button>
                        </div>
                      </div>

                      <div className="grid gap-3 mt-6 md:grid-cols-3 xl:grid-cols-4">
                        {[
                          { label: "Orders", value: report.summary.totalOrders },
                          { label: "Paid Orders", value: report.summary.paidOrders },
                          { label: "Revenue", value: formatCurrency(report.summary.totalRevenue) },
                          { label: "Avg Order", value: formatCurrency(report.summary.avgOrderValue) },
                          { label: "Customers", value: report.summary.totalCustomers },
                          { label: "Customer Accounts", value: report.summary.totalCustomerAccounts },
                          { label: "Restaurants", value: report.summary.activeRestaurants },
                          { label: "Cancelled", value: report.summary.cancelledOrders },
                        ].map((stat) => (
                          <div key={stat.label} className="rounded-3xl bg-bg-light px-4 py-4 text-center">
                            <p className="text-sm text-text-secondary mb-1">{stat.label}</p>
                            <p className="text-3xl font-bold leading-none">{stat.value}</p>
                          </div>
                        ))}
                      </div>

                      <div className="grid gap-4 mt-6 xl:grid-cols-[1.2fr_0.8fr]">
                        <div className="rounded-3xl border border-border-light bg-bg-light/50 p-5">
                          <div className="flex items-center gap-2 mb-3">
                            <TrendingUp size={18} className="text-primary" />
                            <h4 className="font-semibold">Executive Highlights</h4>
                          </div>
                          <div className="space-y-3">
                            {report.highlights.map((highlight) => (
                              <div key={highlight} className="rounded-2xl bg-white px-4 py-3 text-sm text-text-secondary">
                                {highlight}
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="rounded-3xl border border-border-light bg-bg-light/50 p-5">
                          <div className="flex items-center gap-2 mb-3">
                            <Users size={18} className="text-primary" />
                            <h4 className="font-semibold">Customer Signals</h4>
                          </div>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="rounded-2xl bg-white px-4 py-4">
                              <p className="text-xs text-text-secondary mb-1">New Customers</p>
                              <p className="text-2xl font-bold">{report.customerInsights.newCustomers}</p>
                            </div>
                            <div className="rounded-2xl bg-white px-4 py-4">
                              <p className="text-xs text-text-secondary mb-1">Repeat Customers</p>
                              <p className="text-2xl font-bold">{report.customerInsights.repeatCustomers}</p>
                            </div>
                            <div className="rounded-2xl bg-white px-4 py-4 col-span-2">
                              <p className="text-xs text-text-secondary mb-1">Repeat Rate</p>
                              <p className="text-2xl font-bold">{report.customerInsights.repeatRate.toFixed(1)}%</p>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-4 mt-6 lg:grid-cols-2">
                        <div className="rounded-3xl border border-border-light p-5">
                          <h4 className="font-semibold mb-4">Order Status Breakdown</h4>
                          <div className="space-y-3">
                            {report.ordersByStatus.length === 0 ? (
                              <p className="text-sm text-text-secondary">No order status data available.</p>
                            ) : (
                              report.ordersByStatus.map((status) => {
                                const ratio = report.summary.totalOrders > 0
                                  ? Math.max((status.count / report.summary.totalOrders) * 100, 6)
                                  : 0;

                                return (
                                  <div key={status.status}>
                                    <div className="flex items-center justify-between text-sm mb-1.5">
                                      <span className="font-medium">{status.status}</span>
                                      <span className="text-text-secondary">
                                        {status.count} orders · {formatCurrency(status.revenue)}
                                      </span>
                                    </div>
                                    <div className="h-2 rounded-full bg-bg-light overflow-hidden">
                                      <div className="h-full rounded-full bg-primary" style={{ width: `${ratio}%` }} />
                                    </div>
                                  </div>
                                );
                              })
                            )}
                          </div>
                        </div>

                        <div className="rounded-3xl border border-border-light p-5">
                          <h4 className="font-semibold mb-4">Top Selling Items</h4>
                          <div className="space-y-3">
                            {report.topItems.length === 0 ? (
                              <p className="text-sm text-text-secondary">No menu performance data available.</p>
                            ) : (
                              report.topItems.map((item) => (
                                <div key={item.name} className="rounded-2xl bg-bg-light px-4 py-3">
                                  <div className="flex items-center justify-between gap-3">
                                    <div>
                                      <p className="font-medium">{item.name}</p>
                                      <p className="text-xs text-text-secondary">
                                        {item.quantity} qty sold across {item.orders} orders
                                      </p>
                                    </div>
                                    <p className="text-sm font-semibold">{formatCurrency(item.revenue)}</p>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid gap-4 mt-6 xl:grid-cols-[1fr_1fr_1fr]">
                        <div className="rounded-3xl border border-border-light p-5">
                          <div className="flex items-center gap-2 mb-4">
                            <Store size={18} className="text-primary" />
                            <h4 className="font-semibold">Outlet Performance</h4>
                          </div>
                          <div className="space-y-3">
                            {report.topRestaurants.length === 0 ? (
                              <p className="text-sm text-text-secondary">No outlet performance data available.</p>
                            ) : (
                              report.topRestaurants.map((restaurant) => (
                                <div key={restaurant.id} className="rounded-2xl bg-bg-light px-4 py-3">
                                  <p className="font-medium">{restaurant.name}</p>
                                  <p className="text-xs text-text-secondary mt-1">
                                    {restaurant.orders} orders · {formatCurrency(restaurant.revenue)} · Avg {formatCurrency(restaurant.avgOrderValue)}
                                  </p>
                                </div>
                              ))
                            )}
                          </div>
                        </div>

                        <div className="rounded-3xl border border-border-light p-5">
                          <h4 className="font-semibold mb-4">Payment Mix</h4>
                          <div className="space-y-3">
                            {report.paymentMethods.length === 0 ? (
                              <p className="text-sm text-text-secondary">No payment method data available.</p>
                            ) : (
                              report.paymentMethods.map((method) => (
                                <div key={method.method} className="flex items-center justify-between rounded-2xl bg-bg-light px-4 py-3">
                                  <div>
                                    <p className="font-medium">{method.method}</p>
                                    <p className="text-xs text-text-secondary">{method.orders} orders</p>
                                  </div>
                                  <p className="text-sm font-semibold">{formatCurrency(method.revenue)}</p>
                                </div>
                              ))
                            )}
                          </div>
                        </div>

                        <div className="rounded-3xl border border-border-light p-5">
                          <div className="flex items-center gap-2 mb-4">
                            <Lightbulb size={18} className="text-primary" />
                            <h4 className="font-semibold">Insights</h4>
                          </div>
                          <div className="space-y-3">
                            {report.insights.map((insight) => (
                              <div key={insight.title} className="rounded-2xl bg-bg-light px-4 py-3">
                                <div className="flex items-center justify-between gap-3 mb-1.5">
                                  <p className="font-medium">{insight.title}</p>
                                  <Badge variant={getBadgeVariant(insight.tone)}>{insight.tone}</Badge>
                                </div>
                                <p className="text-sm text-text-secondary">{insight.description}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="rounded-3xl border border-border-light p-5 mt-6">
                        <h4 className="font-semibold mb-4">Daily Trend Snapshot</h4>
                        {report.dailyPerformance.length === 0 ? (
                          <p className="text-sm text-text-secondary">No daily trend available for the selected range.</p>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="text-left text-text-secondary border-b border-border-light">
                                  <th className="py-2 pr-4 font-medium">Date</th>
                                  <th className="py-2 pr-4 font-medium">Orders</th>
                                  <th className="py-2 pr-4 font-medium">Revenue</th>
                                  <th className="py-2 pr-4 font-medium">Avg Order</th>
                                  <th className="py-2 font-medium">Customers</th>
                                </tr>
                              </thead>
                              <tbody>
                                {report.dailyPerformance.slice(-7).map((point) => (
                                  <tr key={point.date} className="border-b border-border-light last:border-0">
                                    <td className="py-3 pr-4 font-medium">{point.date}</td>
                                    <td className="py-3 pr-4">{point.orders}</td>
                                    <td className="py-3 pr-4">{formatCurrency(point.revenue)}</td>
                                    <td className="py-3 pr-4">{formatCurrency(point.averageOrderValue)}</td>
                                    <td className="py-3">{point.customers}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
