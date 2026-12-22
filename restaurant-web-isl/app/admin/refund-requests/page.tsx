"use client";

import { StackFoodResourcePage } from "@/components/admin/stackfood-resource-page";

export default function AdminRefundRequestsPage() {
  return (
    <StackFoodResourcePage
      title="Refund Requests"
      breadcrumbsLabel="Refund Requests"
      loadPath="/admin/refund-requests"
      dataKey="requests"
      columns={[
        { key: "orderNumber", label: "Order" },
        { key: "customerName", label: "Customer" },
        { key: "customerPhone", label: "Phone" },
        { key: "restaurantName", label: "Restaurant" },
        { key: "amount", label: "Amount" },
        { key: "paymentMethod", label: "Payment" },
        { key: "reason", label: "Reason" },
        { key: "status", label: "Status" },
        { key: "adminNote", label: "Admin Note" },
        { key: "createdAt", label: "Created" },
      ]}
      createPath="/admin/refund-requests"
      createFields={[
        { name: "orderId", label: "Order ID" },
        { name: "amount", label: "Amount", type: "number" },
        { name: "reason", label: "Reason" },
      ]}
      rowActions={[
        { label: "Approve", path: (row) => `/admin/refund-requests/${row.id}`, body: () => ({ status: "APPROVED" }) },
        { label: "Reject", path: (row) => `/admin/refund-requests/${row.id}`, body: () => ({ status: "REJECTED" }) },
        { label: "Mark Refunded", path: (row) => `/admin/refund-requests/${row.id}`, body: () => ({ status: "REFUNDED" }) },
      ]}
    />
  );
}
