"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import type { Course, ResultRow } from "@/lib/types";

export function ApprovalQueue() {
  const queryClient = useQueryClient();
  const [feedback, setFeedback] = useState("");
  const courses = useQuery({ queryKey: ["admin", "courses"], queryFn: () => api.get<Course[]>("/admin/courses/") });
  const pending = useQuery({
    queryKey: ["admin", "pending-results"],
    queryFn: () => api.get<ResultRow[]>("/admin/results/pending/"),
  });

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["admin", "pending-results"] });
    queryClient.invalidateQueries({ queryKey: ["admin", "courses"] });
    queryClient.invalidateQueries({ queryKey: ["admin", "summary"] });
  };

  const publish = useMutation({
    mutationFn: (courseId: number) => api.post<{ published: number; course: string }>(`/admin/courses/${courseId}/publish/`),
    onSuccess: (data) => {
      setFeedback(`Published ${data.published} results for ${data.course}.`);
      invalidateAll();
    },
    onError: () => setFeedback("Could not publish course results."),
  });

  const reject = useMutation({
    mutationFn: (courseId: number) => api.post<{ returned_to_draft: number; course: string }>(`/admin/courses/${courseId}/reject/`),
    onSuccess: (data) => {
      setFeedback(`Returned ${data.returned_to_draft} results for ${data.course} to draft.`);
      invalidateAll();
    },
    onError: () => setFeedback("Could not return course results to draft."),
  });

  const groupedByCourse = useMemo(() => {
    const groups = new Map<string, { course: Course | undefined; rows: ResultRow[] }>();
    for (const row of pending.data ?? []) {
      const existing = groups.get(row.course_code);
      if (existing) {
        existing.rows.push(row);
      } else {
        groups.set(row.course_code, {
          course: courses.data?.find((item) => item.code === row.course_code),
          rows: [row],
        });
      }
    }
    return Array.from(groups.entries());
  }, [courses.data, pending.data]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Super admin dashboard</p>
        <h1 className="text-2xl font-semibold">Result approval queue</h1>
        <p className="text-sm text-muted-foreground">
          Review submitted course results. Publishing locks scores permanently; returning to draft unlocks them for the lecturer.
        </p>
      </div>

      {feedback ? (
        <div className="flex items-center gap-2 rounded-lg border bg-card px-4 py-2.5 text-sm">
          <MaterialIcon name="info" className="text-[18px] text-primary" />
          <span>{feedback}</span>
        </div>
      ) : null}

      {pending.isLoading ? (
        <Card>
          <CardContent className="py-6 text-sm text-muted-foreground">Loading submissions...</CardContent>
        </Card>
      ) : groupedByCourse.length ? (
        <div className="space-y-4">
          {groupedByCourse.map(([courseCode, group]) => (
            <Card key={courseCode}>
              <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <MaterialIcon name="fact_check" className="text-[20px] text-primary" />
                    {courseCode} {group.course ? `· ${group.course.title}` : ""}
                  </CardTitle>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {group.rows.length} submitted {group.rows.length === 1 ? "result" : "results"}
                    {group.course?.lecturer_identifier ? ` · Lecturer: ${group.course.lecturer_identifier}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-1.5"
                    disabled={!group.course || reject.isPending || publish.isPending}
                    onClick={() => group.course && reject.mutate(group.course.id)}
                  >
                    <MaterialIcon name="undo" className="text-[16px]" />
                    Return to draft
                  </Button>
                  <Button
                    size="sm"
                    className="gap-1.5"
                    disabled={!group.course || publish.isPending || reject.isPending}
                    onClick={() => group.course && publish.mutate(group.course.id)}
                  >
                    <MaterialIcon name="check_circle" className="text-[16px]" />
                    Publish course
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Name</TableHead>
                      <TableHead>CA</TableHead>
                      <TableHead>Exam</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Grade</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {group.rows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="font-medium">{row.student_identifier}</TableCell>
                        <TableCell>{row.student_name}</TableCell>
                        <TableCell>{row.ca_score ?? "—"}</TableCell>
                        <TableCell>{row.exam_score ?? "—"}</TableCell>
                        <TableCell>{row.total_score ?? "—"}</TableCell>
                        <TableCell>{row.grade || "—"}</TableCell>
                        <TableCell>
                          <Badge variant="destructive">Submitted</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="flex items-center gap-2 py-8 text-sm text-muted-foreground">
            <MaterialIcon name="task_alt" className="text-[20px] text-primary" />
            <span>No submissions awaiting approval.</span>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
