import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/api";
import type { Course } from "@/lib/types";

export const Route = createFileRoute("/lecturer/")({
  component: LecturerCourses,
});

function LecturerCourses() {
  const courses = useQuery({
    queryKey: ["lecturer", "courses"],
    queryFn: () => api.get<Course[]>("/lecturer/courses/"),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Assigned courses</h1>
        <p className="text-sm text-muted-foreground">Enter scores, upload CSVs, then submit for approval.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {courses.data?.map((course) => (
          <Link key={course.id} to="/lecturer/$courseId" params={{ courseId: String(course.id) }}>
            <Card className="transition-colors hover:border-primary/50">
              <CardContent className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-semibold">{course.code}</p>
                  <p className="text-sm text-muted-foreground">{course.title}</p>
                  <p className="mt-2 text-xs text-muted-foreground">{course.credit_unit} credits · Level {course.level}</p>
                </div>
                <Badge variant="outline">{course.result_count ?? 0} students</Badge>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
      {!courses.isLoading && !courses.data?.length ? <p className="text-sm text-muted-foreground">No courses assigned.</p> : null}
    </div>
  );
}