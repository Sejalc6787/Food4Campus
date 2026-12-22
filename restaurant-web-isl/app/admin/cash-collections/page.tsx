"use client";

import { StackFoodResourcePage } from "@/components/admin/stackfood-resource-page";

export default function AdminCashCollectionsPage() {
  return (
    <StackFoodResourcePage
      title="Cash Collections"
      breadcrumbsLabel="Cash Collections"
      loadPath="/admin/cash-collections"
      dataKey="collections"
      columns={[
        { key: "collectorType", label: "Collector Type" },
        { key: "collectorId", label: "Collector ID" },
        { key: "amount", label: "Amount" },
        { key: "status", label: "Status" },
        { key: "createdAt", label: "Created" },
      ]}
      createPath="/admin/cash-collections"
      createFields={[
        { name: "collectorType", label: "Collector Type", type: "select", options: [
          { label: "Restaurant", value: "RESTAURANT" },
          { label: "Deliveryman", value: "DELIVERYMAN" },
        ] },
        { name: "collectorId", label: "Collector ID" },
        { name: "orderId", label: "Order ID optional" },
        { name: "amount", label: "Amount", type: "number" },
        { name: "note", label: "Note" },
      ]}
      rowActions={[
        { label: "Collect", path: (row) => `/admin/cash-collections/${row.id}`, body: () => ({ status: "COLLECTED" }) },
        { label: "Adjust", path: (row) => `/admin/cash-collections/${row.id}`, body: () => ({ status: "ADJUSTED" }) },
      ]}
    />
  );
}
