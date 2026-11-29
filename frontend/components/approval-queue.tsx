"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import type { Course, ResultRow } from "@/lib/types";

export function ApprovalQueue() {
  const queryClient = useQueryClient();
  const courses = useQuery({ queryKey: ["admin", "courses"], queryFn: () => api.get<Course[]>("/admin/courses/") });
  const pending = useQuery({
    queryKey: ["admin", "pending-results"],
    queryFn: () => api.get<ResultRow[]>("/admin/results/pending/"),
  });
  const publish = useMutation({
    mutationFn: (courseId: number) => api.post(`/admin/courses/${courseId}/publish/`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "pending-results"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "courses"] });
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Super admin dashboard</p>
        <h1 className="text-2xl font-semibold">Result approval queue</h1>
        <p className="text-sm text-muted-foreground">Publishing locks every result in the course permanently.</p>
      </div>
      <Card>
        <CardHeader><CardTitle>Submitted results</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {pending.data?.map((row) => {
            const course = courses.data?.find((item) => row.course_code === item.code);
            return (
              <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 border-b pb-3">
                <div>
                  <p className="font-medium">{row.course_code} · {row.student_identifier}</p>
                  <p className="text-xs text-muted-foreground">{row.student_name} · {row.total_score} ({row.grade})</p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant="secondary">Submitted</Badge>
                  <Button
                    size="sm"
                    disabled={!course || publish.isPending}
                    onClick={() => course && publish.mutate(course.id)}
                  >
                    Publish course
                  </Button>
                </div>
              </div>
            );
          })}
          {!pending.isLoading && !pending.data?.length ? <p className="text-sm text-muted-foreground">No submissions awaiting approval.</p> : null}
        </CardContent>
      </Card>
    </div>
  );
}