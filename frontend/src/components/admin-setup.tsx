import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import type { Course, Department } from "@/lib/types";

export function AdminSetup() {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const departments = useQuery({ queryKey: ["admin", "departments"], queryFn: () => api.get<Department[]>("/admin/departments/") });
  const courses = useQuery({ queryKey: ["admin", "courses"], queryFn: () => api.get<Course[]>("/admin/courses/") });
  const createDepartment = useMutation({
    mutationFn: (value: { name: string; code: string }) => api.post("/admin/departments/", value),
    onSuccess: () => {
      setMessage("Department created.");
      queryClient.invalidateQueries({ queryKey: ["admin", "departments"] });
    },
  });
  const createCourse = useMutation({
    mutationFn: (value: Record<string, unknown>) => api.post("/admin/courses/", value),
    onSuccess: () => {
      setMessage("Course created.");
      queryClient.invalidateQueries({ queryKey: ["admin", "courses"] });
    },
  });

  const departmentForm = useForm({
    defaultValues: { name: "", code: "" },
    onSubmit: ({ value }) => createDepartment.mutate(value),
  });
  const courseForm = useForm({
    defaultValues: { code: "", title: "", credit_unit: "3", level: "100", semester_type: "FIRST", department: "" },
    onSubmit: ({ value }) =>
      createCourse.mutate({
        ...value,
        credit_unit: Number(value.credit_unit),
        level: Number(value.level),
        department: Number(value.department),
      }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Setup</h1>
        <p className="text-sm text-muted-foreground">Create departments and course offerings.</p>
      </div>
      {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>New department</CardTitle></CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                departmentForm.handleSubmit();
              }}
            >
              <departmentForm.Field name="name" children={(field) => (
                <div className="space-y-2"><Label>Name</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
              )} />
              <departmentForm.Field name="code" children={(field) => (
                <div className="space-y-2"><Label>Code</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} placeholder="CSC" /></div>
              )} />
              <Button type="submit" disabled={createDepartment.isPending}>Create department</Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>New course</CardTitle></CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                courseForm.handleSubmit();
              }}
            >
              <courseForm.Field name="code" children={(field) => (
                <div className="space-y-2"><Label>Code</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} placeholder="CSC 311" /></div>
              )} />
              <courseForm.Field name="title" children={(field) => (
                <div className="space-y-2"><Label>Title</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
              )} />
              <div className="grid grid-cols-2 gap-3">
                <courseForm.Field name="credit_unit" children={(field) => (
                  <div className="space-y-2"><Label>Credit unit</Label><Input type="number" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
                )} />
                <courseForm.Field name="level" children={(field) => (
                  <div className="space-y-2"><Label>Level</Label><Input type="number" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
                )} />
              </div>
              <courseForm.Field name="semester_type" children={(field) => (
                <div className="space-y-2">
                  <Label>Semester</Label>
                  <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)}>
                    <option value="FIRST">First</option><option value="SECOND">Second</option>
                  </select>
                </div>
              )} />
              <courseForm.Field name="department" children={(field) => (
                <div className="space-y-2">
                  <Label>Department</Label>
                  <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)}>
                    <option value="">Select department</option>
                    {departments.data?.map((department) => <option key={department.id} value={department.id}>{department.code}</option>)}
                  </select>
                </div>
              )} />
              <Button type="submit" disabled={createCourse.isPending}>Create course</Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader><CardTitle>Courses</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {courses.data?.map((course) => (
            <div key={course.id} className="flex justify-between border-b pb-2">
              <span>{course.code} · {course.title}</span>
              <span className="text-muted-foreground">{course.department_name ?? course.department}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}