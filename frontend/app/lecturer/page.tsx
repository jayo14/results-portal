"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/lib/api";
import type { Course } from "@/lib/types";

export default function LecturerDashboard() {
  const courses = useQuery({
    queryKey: ["lecturer", "courses"],
    queryFn: () => api.get<Course[]>("/lecturer/courses/"),
  });
  const totalStudents = courses.data?.reduce((sum, course) => sum + (course.result_count ?? 0), 0) ?? 0;
  const creditUnits = courses.data?.reduce((sum, course) => sum + course.credit_unit, 0) ?? 0;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Lecturer dashboard</p>
        <h1 className="text-2xl font-semibold">Assigned courses</h1>
        <p className="text-sm text-muted-foreground">Enter scores, upload CSVs, then submit for approval.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <Card><CardHeader><CardTitle className="text-sm text-muted-foreground">Courses</CardTitle></CardHeader><CardContent className="text-3xl font-semibold">{courses.data?.length ?? 0}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-muted-foreground">Students</CardTitle></CardHeader><CardContent className="text-3xl font-semibold">{totalStudents}</CardContent></Card>
        <Card><CardHeader><CardTitle className="text-sm text-muted-foreground">Credit units</CardTitle></CardHeader><CardContent className="text-3xl font-semibold">{creditUnits}</CardContent></Card>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {courses.data?.map((course) => (
          <Link key={course.id} href={`/lecturer/${course.id}`}>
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