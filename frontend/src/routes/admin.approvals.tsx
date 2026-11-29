import { createFileRoute } from "@tanstack/react-router";

import { ApprovalQueue } from "@/components/approval-queue";

export const Route = createFileRoute("/admin/approvals")({
  component: ApprovalQueue,
});