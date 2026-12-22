"use client";

import { StackFoodResourcePage } from "@/components/admin/stackfood-resource-page";

export default function AdminPayoutsPage() {
  return (
    <StackFoodResourcePage
      title="Payout Attempts"
      breadcrumbsLabel="Payouts"
      loadPath="/admin/payouts"
      dataKey="attempts"
      columns={[
        { key: "withdrawRequestId", label: "Withdraw ID" },
        { key: "ownerType", label: "Owner Type" },
        { key: "ownerId", label: "Owner ID" },
        { key: "amount", label: "Amount" },
        { key: "status", label: "Status" },
        { key: "utr", label: "UTR" },
        { key: "createdAt", label: "Created" },
      ]}
    />
  );
}
