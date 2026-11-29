import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import type { Course, ResultRow } from "@/lib/types";

export const Route = createFileRoute("/admin/")({
  component: AdminOverview,
});

function AdminOverview() {
  const courses = useQuery({
    queryKey: ["admin", "courses"],
    queryFn: () => api.get<Course[]>("/admin/courses/"),
  });
  const pending = useQuery({
    queryKey: ["admin", "pending"],
    queryFn: async () => (await api.get<ResultRow[]>("/admin/results/pending/")).length,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Overview</h1>
        <p className="text-sm text-muted-foreground">Live setup and result pipeline health.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardHeader><CardTitle>Courses</CardTitle></CardHeader><CardContent className="text-3xl font-semibold">{courses.data?.length ?? 0}</CardContent></Card>
        <Card><CardHeader><CardTitle>Awaiting approval</CardTitle></CardHeader><CardContent className="text-3xl font-semibold">{pending.data ?? 0}</CardContent></Card>
        <Card><CardHeader><CardTitle>Published results</CardTitle></CardHeader><CardContent className="text-3xl font-semibold">Locked</CardContent></Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Quick actions</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Link to="/admin/setup">Manage setup</Link>
          <Link to="/admin/approvals">Review submissions</Link>
        </CardContent>
      </Card>
    </div>
  );
}