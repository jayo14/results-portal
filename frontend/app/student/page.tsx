"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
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
  const groups = transcript.data?.groups ?? [];
  const studentMeta = transcript.data?.student;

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
          <h1 className="text-2xl font-semibold">Academic Results</h1>
          <p className="text-sm text-muted-foreground">
            {studentMeta?.name ?? `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim()} · {user?.identifier}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <select
            className="h-10 rounded-md border bg-background px-3 text-sm"
            value={semesterId}
            onChange={(event) => setSemesterId(event.target.value)}
          >
            <option value="">All semesters</option>
            {semesters.data?.map((semester) => (
              <option key={semester.id} value={semester.id}>
                {semester.session_name} {semester.name}
              </option>
            ))}
          </select>
          <Link
            href="/student/registration"
            className="inline-flex items-center gap-1.5 rounded-md border px-4 py-2 text-sm hover:bg-muted"
          >
            <MaterialIcon name="edit_note" className="text-[18px]" />
            Course registration
          </Link>
          <Link
            href="/student/slip"
            className="inline-flex items-center gap-1.5 rounded-md border px-4 py-2 text-sm hover:bg-muted"
          >
            <MaterialIcon name="description" className="text-[18px]" />
            Result slip
          </Link>
        </div>
      </div>

      {studentMeta ? (
        <Card>
          <CardContent className="grid gap-3 pt-6 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <InfoItem label="Matric Number" value={studentMeta.identifier} />
            <InfoItem label="Name" value={studentMeta.name} />
            <InfoItem label="College" value={studentMeta.college || "—"} />
            <InfoItem label="Department" value={studentMeta.department || "—"} />
            <InfoItem label="Programme" value={studentMeta.programme || "—"} />
            <InfoItem label="Current Level" value={studentMeta.current_level ? `${studentMeta.current_level}` : "—"} />
            <InfoItem label="Current Session" value={studentMeta.current_session || "—"} />
            <InfoItem label="Current Semester" value={studentMeta.current_semester || "—"} />
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="GPA" value={transcript.data?.gpa ?? "0.00"} detail="Selected scope" icon="trending_up" />
        <MetricCard title="CGPA" value={transcript.data?.cgpa ?? "0.00"} detail="Cumulative" icon="school" />
        <MetricCard title="Published courses" value={results.length} detail="Visible to student" icon="verified" />
        <MetricCard title="Best grade" value={bestGrade} detail="Highest published" icon="grade" />
      </div>

      {transcript.isLoading ? (
        <Card>
          <CardContent className="py-8 text-sm text-muted-foreground">Loading results...</CardContent>
        </Card>
      ) : groups.length ? (
        <div className="space-y-6">
          {groups.map((group) => (
            <Card key={`${group.level}-${group.semester_id}`}>
              <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-2">
                <CardTitle className="text-base">
                  {group.level} LEVEL - {group.semester_name} SEMESTER - {group.session}
                </CardTitle>
                <Badge variant={group.academic_standing === "Good Standing" ? "secondary" : "destructive"}>
                  {group.academic_standing}
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">S/No.</TableHead>
                      <TableHead>Course Code</TableHead>
                      <TableHead>Course Title</TableHead>
                      <TableHead className="text-right">Course Unit</TableHead>
                      <TableHead>Course Type</TableHead>
                      <TableHead className="text-right">Total Score</TableHead>
                      <TableHead className="text-right">Grade</TableHead>
                      <TableHead className="text-right">Grade Point</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {group.results.map((row, index) => (
                      <TableRow key={row.id}>
                        <TableCell>{index + 1}.</TableCell>
                        <TableCell className="font-medium">{row.course_code}</TableCell>
                        <TableCell>{row.course_title}</TableCell>
                        <TableCell className="text-right">{row.credit_unit}</TableCell>
                        <TableCell>
                          <Badge variant={row.course_type === "CORE" ? "secondary" : "outline"}>
                            {row.course_type_display || row.course_type || "CORE"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{row.total_score ?? "—"}</TableCell>
                        <TableCell className="text-right font-semibold">{row.grade || "—"}</TableCell>
                        <TableCell className="text-right">{row.weighted_point ?? row.grade_point ?? "—"}</TableCell>
                      </TableRow>
                    ))}
                    <TableRow className="bg-muted/40 font-semibold">
                      <TableCell colSpan={3}>Total No of Units</TableCell>
                      <TableCell className="text-right">{group.total_units}</TableCell>
                      <TableCell colSpan={3} />
                      <TableCell className="text-right">{group.total_points}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-3 text-sm">
                  <div className="flex flex-wrap gap-6">
                    <span>GPA: <strong>{group.gpa}</strong></span>
                    <span>Semester&apos;s CGPA: <strong>{group.cgpa}</strong></span>
                  </div>
                  <div className="flex flex-wrap gap-6 text-muted-foreground">
                    <span>Outstandings: <strong className="text-foreground">{group.outstandings.length ? group.outstandings.join(", ") : "None"}</strong></span>
                    <span>Academic Standing: <strong className="text-foreground">{group.academic_standing}</strong></span>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-8 text-sm text-muted-foreground">No published results yet.</CardContent>
        </Card>
      )}
    </div>
  );
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-medium">{value}</p>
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
