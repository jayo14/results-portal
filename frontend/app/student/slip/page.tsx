"use client";

import { useQuery } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { Transcript } from "@/lib/types";

export default function StudentSlipPage() {
  const user = useAuthStore((state) => state.user);
  const transcript = useQuery({
    queryKey: ["student", "transcript", "slip"],
    queryFn: () => api.get<Transcript>("/student/transcript/"),
  });
  const studentMeta = transcript.data?.student;

  return (
    <div className="space-y-6">
      <div className="no-print flex justify-end">
        <Button className="gap-1.5" onClick={() => window.print()}>
          <MaterialIcon name="print" className="text-[18px]" />
          Print slip
        </Button>
      </div>
      <Card className="print-sheet mx-auto max-w-4xl">
        <CardContent className="space-y-6 p-8">
          <header className="border-b pb-5 text-center">
            <h1 className="text-xl font-bold">Academic Result Slip</h1>
            <p className="text-sm text-muted-foreground">Published results only</p>
          </header>
          <div className="grid gap-2 text-sm sm:grid-cols-2">
            <p><strong>Matric Number:</strong> {studentMeta?.identifier ?? user?.identifier}</p>
            <p><strong>Name:</strong> {studentMeta?.name ?? `${user?.first_name ?? ""} ${user?.last_name ?? ""}`.trim()}</p>
            <p><strong>College:</strong> {studentMeta?.college || "—"}</p>
            <p><strong>Department:</strong> {studentMeta?.department || user?.department_name || "—"}</p>
            <p><strong>Programme:</strong> {studentMeta?.programme || "—"}</p>
            <p><strong>Current Level:</strong> {studentMeta?.current_level ?? user?.level ?? "—"}</p>
            <p><strong>Current Session:</strong> {studentMeta?.current_session || "—"}</p>
            <p><strong>Issued:</strong> {new Date().toLocaleDateString()}</p>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Course</TableHead>
                <TableHead>Title</TableHead>
                <TableHead className="text-right">Unit</TableHead>
                <TableHead className="text-right">CA</TableHead>
                <TableHead className="text-right">Exam</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Grade</TableHead>
                <TableHead className="text-right">Point</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transcript.data?.results.map((result) => (
                <TableRow key={result.id}>
                  <TableCell className="font-medium">{result.course_code}</TableCell>
                  <TableCell>{result.course_title}</TableCell>
                  <TableCell className="text-right">{result.credit_unit}</TableCell>
                  <TableCell className="text-right">{result.ca_score ?? "—"}</TableCell>
                  <TableCell className="text-right">{result.exam_score ?? "—"}</TableCell>
                  <TableCell className="text-right">{result.total_score ?? "—"}</TableCell>
                  <TableCell className="text-right">{result.grade}</TableCell>
                  <TableCell className="text-right">{result.weighted_point ?? result.grade_point ?? "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <footer className="flex justify-between border-t pt-5 text-sm">
            <span>GPA: <strong>{transcript.data?.gpa ?? "0.00"}</strong></span>
            <span>CGPA: <strong>{transcript.data?.cgpa ?? "0.00"}</strong></span>
          </footer>
        </CardContent>
      </Card>
    </div>
  );
}
