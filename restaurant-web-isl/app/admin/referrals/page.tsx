"use client";

import { StackFoodResourcePage } from "@/components/admin/stackfood-resource-page";

export default function AdminReferralsPage() {
  return (
    <StackFoodResourcePage
      title="Referrals"
      breadcrumbsLabel="Referrals"
      loadPath="/admin/referrals"
      dataKey="referrals"
      columns={[
        { key: "referrerUserId", label: "Referrer" },
        { key: "referredUserId", label: "Referred" },
        { key: "referralCode", label: "Code" },
        { key: "rewardAmount", label: "Reward" },
        { key: "rewardPoints", label: "Points" },
        { key: "status", label: "Status" },
      ]}
      rowActions={[
        { label: "Approve", path: (row) => `/admin/referrals/${row.id}`, body: () => ({ status: "APPROVED" }) },
        { label: "Reject", path: (row) => `/admin/referrals/${row.id}`, body: () => ({ status: "REJECTED" }) },
      ]}
    />
  );
}
