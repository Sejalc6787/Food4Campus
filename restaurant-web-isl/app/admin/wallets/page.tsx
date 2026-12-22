"use client";

import { StackFoodResourcePage } from "@/components/admin/stackfood-resource-page";

export default function AdminWalletsPage() {
  return (
    <StackFoodResourcePage
      title="Wallets"
      breadcrumbsLabel="Wallets"
      loadPath="/admin/wallets"
      dataKey="wallets"
      columns={[
        { key: "ownerType", label: "Owner Type" },
        { key: "ownerName", label: "Name" },
        { key: "ownerPhone", label: "Phone" },
        { key: "balance", label: "Balance" },
        { key: "holdAmount", label: "Hold" },
        { key: "completedOrders", label: "Completed Orders" },
        { key: "latestOrderId", label: "Latest Order ID" },
        { key: "latestNote", label: "Latest Activity" },
        { key: "latestActivityAt", label: "Updated" },
      ]}
      createPath="/admin/wallet-transactions"
      createFields={[
        { name: "ownerType", label: "Owner Type", type: "select", options: [
          { label: "Admin", value: "ADMIN" },
          { label: "Restaurant", value: "RESTAURANT" },
          { label: "Deliveryman", value: "DELIVERYMAN" },
          { label: "Customer", value: "CUSTOMER" },
        ] },
        { name: "ownerId", label: "Owner ID" },
        { name: "type", label: "Transaction Type", type: "select", options: [
          { label: "Credit", value: "CREDIT" },
          { label: "Debit", value: "DEBIT" },
          { label: "Adjustment", value: "ADJUSTMENT" },
        ] },
        { name: "amount", label: "Amount", type: "number" },
        { name: "note", label: "Note" },
      ]}
    />
  );
}
