"use client";

import { StackFoodResourcePage } from "@/components/admin/stackfood-resource-page";

export default function AdminNotificationTemplatesPage() {
  return (
    <StackFoodResourcePage
      title="Notification Templates"
      breadcrumbsLabel="Notification Templates"
      loadPath="/admin/notification-templates"
      dataKey="templates"
      columns={[
        { key: "channel", label: "Channel" },
        { key: "event", label: "Event" },
        { key: "title", label: "Title" },
        { key: "body", label: "Body" },
        { key: "isActive", label: "Active" },
      ]}
      createPath="/admin/notification-templates"
      createFields={[
        { name: "channel", label: "Channel", type: "select", options: [
          { label: "Push", value: "push" },
          { label: "SMS", value: "sms" },
          { label: "Email", value: "email" },
        ] },
        { name: "event", label: "Event" },
        { name: "title", label: "Title" },
        { name: "body", label: "Body", type: "textarea" },
      ]}
      rowActions={[
        { label: "Disable", path: (row) => `/admin/notification-templates/${row.id}`, body: () => ({ isActive: false }) },
      ]}
    />
  );
}
