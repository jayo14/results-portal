import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import type { Semester, Transcript } from "@/lib/types";
import { ResultsTable } from "@/components/results-table";
import { useAuthStore } from "@/lib/auth-store";

export const Route = createFileRoute("/student/")({
  component: StudentResults,
});

function StudentResults() {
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Published results</h1>
          <p className="text-sm text-muted-foreground">{user?.first_name} {user?.last_name} · {user?.identifier}</p>
        </div>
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
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card><CardHeader><CardTitle>GPA</CardTitle></CardHeader><CardContent className="text-4xl font-semibold">{transcript.data?.gpa ?? "0.00"}</CardContent></Card>
        <Card><CardHeader><CardTitle>CGPA</CardTitle></CardHeader><CardContent className="text-4xl font-semibold">{transcript.data?.cgpa ?? "0.00"}</CardContent></Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Courses</CardTitle></CardHeader>
        <CardContent>
          {transcript.data?.results.length ? (
            <ResultsTable data={transcript.data.results} />
          ) : (
            <p className="text-sm text-muted-foreground">No published results yet.</p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}