"use client";

import { StackFoodResourcePage } from "@/components/admin/stackfood-resource-page";

export default function AdminCancellationReasonsPage() {
  return (
    <StackFoodResourcePage
      title="Cancellation Reasons"
      breadcrumbsLabel="Cancellation Reasons"
      loadPath="/admin/cancellation-reasons"
      dataKey="reasons"
      columns={[
        { key: "role", label: "Role" },
        { key: "reason", label: "Reason" },
        { key: "isActive", label: "Active" },
        { key: "sortOrder", label: "Sort" },
      ]}
      createPath="/admin/cancellation-reasons"
      createFields={[
        { name: "role", label: "Role", type: "select", options: [
          { label: "Admin", value: "ADMIN" },
          { label: "Customer", value: "CUSTOMER" },
          { label: "Restaurant", value: "RESTAURANT" },
          { label: "Deliveryman", value: "DELIVERYMAN" },
        ] },
        { name: "reason", label: "Reason" },
        { name: "sortOrder", label: "Sort Order", type: "number" },
      ]}
      rowActions={[
        { label: "Disable", path: (row) => `/admin/cancellation-reasons/${row.id}`, body: () => ({ isActive: false }) },
        { label: "Delete", method: "DELETE", path: (row) => `/admin/cancellation-reasons/${row.id}` },
      ]}
    />
  );
}
