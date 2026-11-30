"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import { ResultsTable } from "@/components/results-table";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { Semester, Transcript } from "@/lib/types";

export default function StudentDashboard() {
  const user = useAuthStore((state) => state.user);
  const [semesterId, setSemesterId] = useState("");
  const semesters = useQuery({
    queryKey: ["student", "semesters"],
    queryFn: () => api.get<Semester[]>("/student/semesters/"),
  });
  const transcript = useQuery({
    queryKey: ["student", "transcript", semesterId],
    queryFn: () => api.get<Transcript>(`/student/transcript/${semesterId ? `?semester_id=${semesterId}` : ""}`),
  });
  const results = transcript.data?.results ?? [];
  const bestGrade = results.some((row) => row.grade === "A")
    ? "A"
    : results.some((row) => row.grade === "B")
      ? "B"
      : results.some((row) => row.grade)
        ? results.find((row) => row.grade)?.grade ?? "—"
        : "—";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Student dashboard</p>
          <h1 className="text-2xl font-semibold">Published results</h1>
          <p className="text-sm text-muted-foreground">{user?.first_name} {user?.last_name} · {user?.identifier}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            className="h-10 rounded-md border bg-background px-3 text-sm"
            value={semesterId}
            onChange={(event) => setSemesterId(event.target.value)}
          >
            <option value="">All semesters</option>
            {semesters.data?.map((semester) => (
              <option key={semester.id} value={semester.id}>{semester.session_name} {semester.name}</option>
            ))}
          </select>
          <Link href="/student/slip" className="inline-flex items-center gap-1.5 rounded-md border px-4 py-2 text-sm hover:bg-muted">
            <MaterialIcon name="description" className="text-[18px]" />
            Result slip
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="GPA" value={transcript.data?.gpa ?? "0.00"} detail="Current semester" icon="trending_up" />
        <MetricCard title="CGPA" value={transcript.data?.cgpa ?? "0.00"} detail="Cumulative" icon="school" />
        <MetricCard title="Published courses" value={results.length} detail="Visible to student" icon="verified" />
        <MetricCard title="Best grade" value={bestGrade} detail="Highest published" icon="grade" />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Courses</CardTitle>
          <Badge variant="secondary">Published only</Badge>
        </CardHeader>
        <CardContent>
          {transcript.isLoading ? (
            <p className="text-sm text-muted-foreground">Loading results...</p>
          ) : results.length ? (
            <ResultsTable data={results} />
          ) : (
            <p className="text-sm text-muted-foreground">No published results yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({ title, value, detail, icon }: { title: string; value: number | string; detail: string; icon: string }) {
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