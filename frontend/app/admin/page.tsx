"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { api } from "@/lib/api";
import type { AdminSummary, AuditLogItem, Course } from "@/lib/types";

export default function AdminDashboard() {
  const summary = useQuery({
    queryKey: ["admin", "summary"],
    queryFn: () => api.get<AdminSummary>("/admin/summary/"),
  });
  const courses = useQuery({
    queryKey: ["admin", "courses"],
    queryFn: () => api.get<Course[]>("/admin/courses/"),
  });
  const auditLogs = useQuery({
    queryKey: ["admin", "audit-logs"],
    queryFn: () => api.get<AuditLogItem[]>("/admin/audit-logs/"),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Super admin dashboard</p>
          <h1 className="text-2xl font-semibold">Result pipeline overview</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant={summary.data?.active_session ? "default" : "outline"} className="gap-1.5">
            <MaterialIcon name="calendar_month" className="text-[14px]" />
            {summary.data?.active_semester ?? summary.data?.active_session ?? "No active session"}
          </Badge>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Courses"
          value={summary.data?.courses ?? 0}
          detail={`${summary.data?.departments ?? 0} departments`}
          icon="menu_book"
        />
        <MetricCard
          title="Awaiting approval"
          value={summary.data?.pending_results ?? 0}
          detail={`${summary.data?.draft_results ?? 0} in draft`}
          icon="pending_actions"
        />
        <MetricCard
          title="Published results"
          value={summary.data?.published_results ?? 0}
          detail="Locked & visible to students"
          icon="verified"
        />
        <MetricCard
          title="Users"
          value={(summary.data?.lecturers ?? 0) + (summary.data?.students ?? 0)}
          detail={`${summary.data?.lecturers ?? 0} lecturers · ${summary.data?.students ?? 0} students`}
          icon="group"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MaterialIcon name="bolt" className="text-[20px] text-primary" />
              Pipeline actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <ActionRow
              label="Manage departments, sessions, courses, and users"
              href="/admin/setup"
              icon="tune"
            />
            <ActionRow
              label="Review, publish, or return submitted results"
              href="/admin/approvals"
              icon="fact_check"
            />
            <div className="flex items-center justify-between border-b pb-3">
              <span>Departments configured</span>
              <Badge variant={summary.data?.departments ? "secondary" : "outline"}>
                {summary.data?.departments ? `${summary.data.departments} active` : "Setup required"}
              </Badge>
            </div>
            <div className="flex items-center justify-between">
              <span>Approval mode</span>
              <span className="text-muted-foreground">Publish locks course permanently</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MaterialIcon name="checklist" className="text-[20px] text-primary" />
              Course result status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {courses.data?.slice(0, 6).map((course) => (
              <div key={course.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 last:border-b-0 last:pb-0">
                <div className="min-w-0">
                  <p className="font-medium truncate">{course.code} · {course.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {course.lecturer_identifier ?? "Unassigned"} · {course.result_count ?? 0} enrolled
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(course.submitted_count ?? 0) > 0 ? (
                    <Badge variant="destructive">{course.submitted_count} submitted</Badge>
                  ) : null}
                  {(course.published_count ?? 0) > 0 ? (
                    <Badge variant="secondary">{course.published_count} published</Badge>
                  ) : null}
                  {(course.draft_count ?? 0) > 0 ? (
                    <Badge variant="outline">{course.draft_count} draft</Badge>
                  ) : null}
                </div>
              </div>
            ))}
            {!courses.isLoading && !courses.data?.length ? (
              <p className="text-muted-foreground">No courses created yet.</p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MaterialIcon name="history" className="text-[20px] text-primary" />
            Recent score audit logs
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5 text-sm">
          {auditLogs.data?.slice(0, 8).map((log) => (
            <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 last:border-b-0 last:pb-0">
              <div>
                <p className="font-medium">
                  {log.course_code} · {log.student_identifier}
                </p>
                <p className="text-xs text-muted-foreground">
                  Updated by {log.changed_by} · CA: {log.old_ca ?? "—"} → {log.new_ca ?? "—"} · Exam: {log.old_exam ?? "—"} → {log.new_exam ?? "—"}
                </p>
              </div>
              <span className="text-xs text-muted-foreground">
                {new Date(log.changed_at).toLocaleString()}
              </span>
            </div>
          ))}
          {!auditLogs.isLoading && !auditLogs.data?.length ? (
            <p className="text-muted-foreground">No score changes recorded yet.</p>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({
  title,
  value,
  detail,
  icon,
}: {
  title: string;
  value: number | string;
  detail: string;
  icon: string;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm text-muted-foreground">{title}</CardTitle>
        <MaterialIcon name={icon} className="text-[20px] text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-semibold">{value}</p>
        <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
      </CardContent>
    </Card>
  );
}

function ActionRow({ label, href, icon }: { label: string; href: string; icon: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b pb-3">
      <div className="flex items-center gap-2">
        <MaterialIcon name={icon} className="text-[18px] text-muted-foreground" />
        <span>{label}</span>
      </div>
      <Link href={href} className="rounded-md border px-3 py-1 text-xs font-medium hover:bg-muted">
        Open
      </Link>
    </div>
  );
}
