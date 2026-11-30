"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MaterialIcon } from "@/components/ui/material-icon";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { useAuthStore } from "@/lib/auth-store";
import type { StudentRegistrationPayload } from "@/lib/types";

export default function StudentRegistrationPage() {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const registration = useQuery({
    queryKey: ["student", "registration"],
    queryFn: () => api.get<StudentRegistrationPayload>("/student/registration/"),
  });

  useEffect(() => {
    if (registration.data) {
      setSelectedIds(registration.data.registered_courses.map((course) => course.id));
    }
  }, [registration.data]);

  const lockedIds = useMemo(
    () =>
      new Set(
        registration.data?.registered_courses
          .filter((course) => !course.can_drop)
          .map((course) => course.id) ?? [],
      ),
    [registration.data],
  );

  const availableCourses = useMemo(
    () => registration.data?.available_courses ?? [],
    [registration.data?.available_courses],
  );
  const registeredCourses = registration.data?.registered_courses ?? [];
  const semester = registration.data?.semester ?? null;

  const selectedUnits = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    return availableCourses
      .filter((course) => selectedSet.has(course.id))
      .reduce((sum, course) => sum + course.credit_unit, 0);
  }, [availableCourses, selectedIds]);

  const save = useMutation({
    mutationFn: (courseIds: number[]) =>
      api.post<StudentRegistrationPayload>("/student/registration/", { course_ids: courseIds }),
    onSuccess: (data) => {
      setFeedback({ type: "ok", text: `Course registration saved (${data.total_units} units).` });
      queryClient.invalidateQueries({ queryKey: ["student", "registration"] });
      queryClient.invalidateQueries({ queryKey: ["student", "registration-history"] });
    },
    onError: (err: unknown) => {
      const msg = err instanceof Error ? err.message : "Could not save course registration.";
      setFeedback({ type: "error", text: msg });
    },
  });

  const toggleCourse = (courseId: number) => {
    if (lockedIds.has(courseId)) return;
    setSelectedIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId],
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">
            Course Registration {semester ? `${semester.name} SEMESTER ${semester.session_name} SESSION` : ""}
          </p>
          <h1 className="text-2xl font-semibold">Welcome, {user?.identifier}</h1>
          <p className="text-sm text-muted-foreground">
            {user?.department_name ?? "Department not assigned"}
            {user?.level ? ` · Level ${user.level}` : ""}
          </p>
        </div>
        {semester ? (
          <Badge variant={semester.registration_open ? "default" : "destructive"} className="gap-1.5">
            <MaterialIcon name={semester.registration_open ? "lock_open" : "lock"} className="text-[14px]" />
            {semester.registration_open ? "Registration Open" : "Registration Closed"}
          </Badge>
        ) : null}
      </div>

      {semester?.registration_deadline ? (
        <div className="flex items-center gap-2 rounded-lg border bg-card px-4 py-3 text-sm">
          <MaterialIcon name="info" className="text-[18px] text-primary" />
          <span>
            Course Registration ends on{" "}
            <strong>{new Date(semester.registration_deadline).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</strong>.
            Allowed credit load: <strong>{semester.min_credit_units} – {semester.max_credit_units} units</strong>.
          </span>
        </div>
      ) : null}

      {feedback ? (
        <div
          className={`flex items-center gap-2 rounded-lg border px-4 py-3 text-sm ${
            feedback.type === "error" ? "border-destructive/40 text-destructive" : "bg-card text-foreground"
          }`}
        >
          <MaterialIcon name={feedback.type === "error" ? "error" : "check_circle"} className="text-[18px]" />
          <span>{feedback.text}</span>
        </div>
      ) : null}

      {!semester && !registration.isLoading ? (
        <Card>
          <CardContent className="py-8 text-sm text-muted-foreground">
            No active semester is currently open for course registration.
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader className="flex flex-wrap flex-row items-center justify-between gap-4">
              <CardTitle className="flex items-center gap-2">
                <MaterialIcon name="playlist_add_check" className="text-[20px] text-primary" />
                Available Courses for the Semester
              </CardTitle>
              <div className="flex items-center gap-3">
                <span className="text-sm text-muted-foreground">
                  Selected: <strong>{selectedUnits}</strong> units
                </span>
                <Button
                  size="sm"
                  className="gap-1.5"
                  disabled={!semester?.registration_open || save.isPending}
                  onClick={() => save.mutate(selectedIds)}
                >
                  <MaterialIcon name="save" className="text-[16px]" />
                  {save.isPending ? "Saving..." : "Save registration"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {registration.isLoading ? (
                <p className="text-sm text-muted-foreground">Loading available courses...</p>
              ) : availableCourses.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">S/No.</TableHead>
                      <TableHead className="w-16">Pick</TableHead>
                      <TableHead>Course Code</TableHead>
                      <TableHead>Course Title</TableHead>
                      <TableHead>Course Status</TableHead>
                      <TableHead className="text-right">Course Unit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {availableCourses.map((course, idx) => {
                      const checked = selectedIds.includes(course.id);
                      const locked = lockedIds.has(course.id);
                      return (
                        <TableRow key={course.id}>
                          <TableCell>{idx + 1}.</TableCell>
                          <TableCell>
                            <input
                              type="checkbox"
                              className="h-4 w-4 accent-primary cursor-pointer"
                              checked={checked}
                              disabled={locked || !semester?.registration_open}
                              onChange={() => toggleCourse(course.id)}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{course.code}</TableCell>
                          <TableCell>{course.title}</TableCell>
                          <TableCell>
                            <Badge variant={course.course_type === "CORE" ? "secondary" : "outline"}>
                              {course.elective_group || course.course_type_display || course.course_type || "CORE"}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">{course.credit_unit}</TableCell>
                        </TableRow>
                      );
                    })}
                    <TableRow className="bg-muted/40 font-semibold">
                      <TableCell colSpan={5} className="text-right">Total Selected Units</TableCell>
                      <TableCell className="text-right">{selectedUnits}</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No courses found for your department and level in this semester.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MaterialIcon name="fact_check" className="text-[20px] text-primary" />
                Courses Registered for ({registration.data?.total_units ?? 0} units)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {registeredCourses.length ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">S/No.</TableHead>
                      <TableHead>Course Code</TableHead>
                      <TableHead>Course Title</TableHead>
                      <TableHead>Course Status</TableHead>
                      <TableHead className="text-right">Course Unit</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {registeredCourses.map((course, idx) => (
                      <TableRow key={course.id}>
                        <TableCell>{idx + 1}.</TableCell>
                        <TableCell className="font-medium">{course.code}</TableCell>
                        <TableCell>{course.title}</TableCell>
                        <TableCell>
                          <Badge variant={course.course_type === "CORE" ? "secondary" : "outline"}>
                            {course.elective_group || course.course_type_display || course.course_type || "CORE"}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{course.credit_unit}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <p className="text-sm text-muted-foreground">You have not registered any courses for this semester yet.</p>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
