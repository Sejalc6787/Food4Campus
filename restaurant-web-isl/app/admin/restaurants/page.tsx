"use client";

import { useEffect, useState } from "react";
import { Header, PageHeader } from "@/components/layout/header";
import { Button, Badge, Input, Select, EmptyState } from "@/components/ui";
import { DataTable } from "@/components/ui/data-table";
import { useAdminStore, type Restaurant } from "@/lib/stores/admin-store";
import { useTenant } from "@/lib/whitelabel";
import {
  Plus, Search, Eye, ToggleLeft, ToggleRight, MapPin, Star, Phone,
} from "lucide-react";
import Link from "next/link";

export default function AdminRestaurantsPage() {
  const tenant = useTenant();
  const { restaurants, isLoading, fetchRestaurants, updateRestaurantStatus } = useAdminStore();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  useEffect(() => {
    fetchRestaurants();
  }, []);

  const filtered = restaurants.filter((r) => {
    const matchSearch = r.name.toLowerCase().includes(search.toLowerCase()) || r.address.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "ALL" || (statusFilter === "ACTIVE" ? r.isActive : !r.isActive);
    return matchSearch && matchStatus;
  });

  const handleToggleStatus = async (id: string, isActive: boolean) => {
    await updateRestaurantStatus(id, isActive ? "INACTIVE" : "ACTIVE");
  };

  const columns = [
    {
      key: "name" as const,
      header: "Restaurant",
      sortable: true,
      render: (r: Restaurant) => (
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
            {r.name.charAt(0)}
          </div>
          <div>
            <p className="text-sm font-semibold">{r.name}</p>
            <p className="text-xs text-text-secondary flex items-center gap-1"><MapPin size={10} />{r.address}</p>
          </div>
        </div>
      ),
    },
    {
      key: "phone" as const,
      header: "Contact",
      render: (r: Restaurant) => (
        <div>
          <p className="text-sm">{r.phone}</p>
          <p className="text-xs text-text-secondary">{r.email}</p>
        </div>
      ),
    },
    {
      key: "rating" as const,
      header: "Rating",
      sortable: true,
      render: (r: Restaurant) => (
        <div className="flex items-center gap-1">
          <Star size={14} className="fill-yellow-400 text-yellow-400" />
          <span className="text-sm font-medium">{r.rating?.toFixed(1) || "N/A"}</span>
        </div>
      ),
    },
    {
      key: "totalOrders" as const,
      header: "Orders",
      sortable: true,
      render: (r: Restaurant) => <span className="text-sm">{r.totalOrders || 0}</span>,
    },
    {
      key: "isActive" as const,
      header: "Status",
      render: (r: Restaurant) => (
        <Badge variant={r.isActive ? "success" : "danger"}>
          {r.isActive ? "Active" : "Inactive"}
        </Badge>
      ),
    },
    {
      key: "id" as const,
      header: "Actions",
      render: (r: Restaurant) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleToggleStatus(r.id, r.isActive)}
            className={r.isActive ? "text-green-600" : "text-text-secondary"}
            title={r.isActive ? "Deactivate" : "Activate"}
          >
            {r.isActive ? <ToggleRight size={22} /> : <ToggleLeft size={22} />}
          </button>
          <a href={`/admin/restaurants/${r.id}`} className="text-primary hover:underline text-xs font-medium flex items-center gap-1">
            <Eye size={14} /> View
          </a>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-bg-light">
      <Header title="Restaurants" />
      <div className="p-6">
        <PageHeader
          title="Restaurant Management"
          breadcrumbs={[{ label: "Admin", href: "/admin" }, { label: "Restaurants" }]}
          actions={
            <Link href="/admin/restaurants/new">
              <Button size="sm" icon={<Plus size={16} />}>
                Add Restaurant
              </Button>
            </Link>
          }
        />

        <div className="flex flex-wrap items-center gap-3 mb-6">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary" />
            <input
              type="text"
              placeholder="Search restaurants..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border-light focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none"
            />
          </div>
          <Select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            options={[
              { value: "ALL", label: "All Status" },
              { value: "ACTIVE", label: "Active" },
              { value: "INACTIVE", label: "Inactive" },
            ]}
          />
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          isLoading={isLoading}
          emptyMessage="No restaurants found"
          pageSize={20}
        />
      </div>
    </div>
  );
}
