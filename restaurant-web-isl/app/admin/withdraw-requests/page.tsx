"use client";

import { StackFoodResourcePage } from "@/components/admin/stackfood-resource-page";

export default function AdminWithdrawRequestsPage() {
  return (
    <StackFoodResourcePage
      title="Withdraw Requests"
      breadcrumbsLabel="Withdraw Requests"
      loadPath="/admin/withdraw-requests"
      dataKey="requests"
      columns={[
        { key: "ownerType", label: "Owner Type" },
        { key: "ownerId", label: "Owner ID" },
        { key: "amount", label: "Amount" },
        { key: "status", label: "Status" },
        { key: "createdAt", label: "Requested" },
      ]}
      createPath="/admin/withdraw-requests"
      createFields={[
        { name: "ownerType", label: "Owner Type", type: "select", options: [
          { label: "Restaurant", value: "RESTAURANT" },
          { label: "Deliveryman", value: "DELIVERYMAN" },
        ] },
        { name: "ownerId", label: "Owner ID" },
        { name: "amount", label: "Amount", type: "number" },
        { name: "fundAccountType", label: "Fund Account Type", type: "select", options: [
          { label: "Bank Account", value: "BANK_ACCOUNT" },
          { label: "UPI", value: "UPI" },
        ] },
        { name: "upi", label: "UPI ID" },
        { name: "note", label: "Note" },
      ]}
      rowActions={[
        { label: "Approve", path: (row) => `/admin/withdraw-requests/${row.id}`, body: () => ({ status: "APPROVED" }) },
        { label: "Reject", path: (row) => `/admin/withdraw-requests/${row.id}`, body: () => ({ status: "REJECTED" }) },
        { label: "Process", method: "POST", path: (row) => `/admin/payouts/${row.id}/process` },
      ]}
    />
  );
}
