"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import type { AcademicSession, Course, ResultRow, User } from "@/lib/types";

export default function AdminDashboard() {
  const courses = useQuery({ queryKey: ["admin", "courses"], queryFn: () => api.get<Course[]>("/admin/courses/") });
  const pending = useQuery({
    queryKey: ["admin", "pending"],
    queryFn: async () => (await api.get<ResultRow[]>("/admin/results/pending/")).length,
  });
  const users = useQuery({ queryKey: ["admin", "users"], queryFn: () => api.get<User[]>("/admin/users/") });
  const sessions = useQuery({ queryKey: ["admin", "sessions"], queryFn: () => api.get<AcademicSession[]>("/admin/sessions/") });
  const activeSession = sessions.data?.find((session) => session.is_active);
  const pendingCourses = new Set(
    courses.data?.filter((course) => (course.result_count ?? 0) > 0).map((course) => course.id) ?? [],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Super admin dashboard</p>
          <h1 className="text-2xl font-semibold">Result pipeline overview</h1>
        </div>
        <Badge variant={activeSession ? "default" : "outline"}>
          {activeSession ? `${activeSession.session} active` : "No active session"}
        </Badge>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Courses" value={courses.data?.length ?? 0} detail={`${pendingCourses.size} with results`} />
        <MetricCard title="Awaiting approval" value={pending.data ?? 0} detail="Submitted result rows" />
        <MetricCard title="Users" value={users.data?.length ?? 0} detail="Students and staff" />
        <MetricCard title="Published" value="Locked" detail="Immutable after approval" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Pipeline actions</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ActionRow label="Create users and academic sessions" href="/admin/setup" />
            <ActionRow label="Review submitted course results" href="/admin/approvals" />
            <div className="flex items-center justify-between border-b pb-3">
              <span>Departments configured</span>
              <span className="text-muted-foreground">{courses.data?.length ? "Ready" : "Setup required"}</span>
            </div>
            <div className="flex items-center justify-between">
              <span>Approval mode</span>
              <span className="text-muted-foreground">Publish locks course</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Courses needing attention</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            {courses.data?.filter((course) => (course.result_count ?? 0) > 0).slice(0, 6).map((course) => (
              <div key={course.id} className="flex justify-between border-b pb-2">
                <span>{course.code} · {course.title}</span>
                <span className="text-muted-foreground">{course.result_count} students</span>
              </div>
            ))}
            {!courses.data?.some((course) => (course.result_count ?? 0) > 0) ? (
              <p className="text-muted-foreground">No course result activity yet.</p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function MetricCard({ title, value, detail }: { title: string; value: number | string; detail: string }) {
  return (
    <Card>
      <CardHeader><CardTitle className="text-sm text-muted-foreground">{title}</CardTitle></CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}

function ActionRow({ label, href }: { label: string; href: string }) {
  return (
    <div className="flex items-center justify-between border-b pb-3">
      <span>{label}</span>
      <Link href={href} className="rounded-md border px-3 py-1 text-xs hover:bg-muted">Open</Link>
    </div>
  );
}