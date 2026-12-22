"use client";

import { StackFoodResourcePage } from "@/components/admin/stackfood-resource-page";

export default function AdminLoyaltyPage() {
  return (
    <StackFoodResourcePage
      title="Loyalty Points"
      breadcrumbsLabel="Loyalty"
      loadPath="/admin/loyalty"
      dataKey="transactions"
      columns={[
        { key: "userId", label: "User ID" },
        { key: "points", label: "Points" },
        { key: "type", label: "Type" },
        { key: "note", label: "Note" },
        { key: "createdAt", label: "Created" },
      ]}
      createPath="/admin/loyalty/transactions"
      createFields={[
        { name: "userId", label: "User ID" },
        { name: "points", label: "Points", type: "number" },
        { name: "type", label: "Type" },
        { name: "note", label: "Note" },
      ]}
    />
  );
}
