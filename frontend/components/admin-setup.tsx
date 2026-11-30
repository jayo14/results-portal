"use client";

import { useState } from "react";
import { useForm } from "@tanstack/react-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { api } from "@/lib/api";
import type { AcademicSession, Course, Department, Enrollment, Role, Semester, User } from "@/lib/types";

export function AdminSetup() {
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const departments = useQuery({ queryKey: ["admin", "departments"], queryFn: () => api.get<Department[]>("/admin/departments/") });
  const courses = useQuery({ queryKey: ["admin", "courses"], queryFn: () => api.get<Course[]>("/admin/courses/") });
  const users = useQuery({ queryKey: ["admin", "users"], queryFn: () => api.get<User[]>("/admin/users/") });
  const sessions = useQuery({ queryKey: ["admin", "sessions"], queryFn: () => api.get<AcademicSession[]>("/admin/sessions/") });
  const semesters = useQuery({ queryKey: ["admin", "semesters"], queryFn: () => api.get<Semester[]>("/admin/semesters/") });
  const enrollments = useQuery({ queryKey: ["admin", "enrollments"], queryFn: () => api.get<Enrollment[]>("/admin/enrollments/") });

  const createDepartment = useMutation({
    mutationFn: (value: { name: string; code: string; college?: string; programme?: string }) =>
      api.post("/admin/departments/", value),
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
  const createUser = useMutation({
    mutationFn: (value: Record<string, unknown>) => api.post("/admin/users/", value),
    onSuccess: () => {
      setMessage("User created.");
      queryClient.invalidateQueries({ queryKey: ["admin", "users"] });
    },
  });
  const createSession = useMutation({
    mutationFn: (value: Record<string, unknown>) => api.post("/admin/sessions/", value),
    onSuccess: () => {
      setMessage("Academic session created.");
      queryClient.invalidateQueries({ queryKey: ["admin", "sessions"] });
    },
  });
  const createSemester = useMutation({
    mutationFn: (value: Record<string, unknown>) => api.post("/admin/semesters/", value),
    onSuccess: () => {
      setMessage("Semester created.");
      queryClient.invalidateQueries({ queryKey: ["admin", "semesters"] });
    },
  });
  const createEnrollment = useMutation({
    mutationFn: (value: Record<string, unknown>) => api.post("/admin/enrollments/", value),
    onSuccess: () => {
      setMessage("Enrollment created.");
      queryClient.invalidateQueries({ queryKey: ["admin", "enrollments"] });
    },
  });

  const departmentForm = useForm({
    defaultValues: { name: "", code: "", college: "", programme: "" },
    onSubmit: ({ value }) => createDepartment.mutate(value),
  });
  const courseForm = useForm({
    defaultValues: {
      code: "",
      title: "",
      credit_unit: "3",
      level: "100",
      semester_type: "FIRST",
      course_type: "CORE",
      department: "",
      lecturer: "",
    },
    onSubmit: ({ value }) =>
      createCourse.mutate({
        ...value,
        credit_unit: Number(value.credit_unit),
        level: Number(value.level),
        department: Number(value.department),
        lecturer: value.lecturer ? Number(value.lecturer) : null,
      }),
  });
  const userForm = useForm({
    defaultValues: {
      username: "",
      identifier: "",
      email: "",
      first_name: "",
      last_name: "",
      role: "STUDENT" as Role,
      level: "100",
      department: "",
      password: "",
    },
    onSubmit: ({ value }) =>
      createUser.mutate({
        ...value,
        level: value.role === "STUDENT" && value.level ? Number(value.level) : null,
        department: value.department ? Number(value.department) : null,
        password: value.password || undefined,
      }),
  });
  const sessionForm = useForm({
    defaultValues: { session: "", is_active: false },
    onSubmit: ({ value }) => createSession.mutate(value),
  });
  const semesterForm = useForm({
    defaultValues: {
      session: "",
      name: "FIRST",
      is_active: false,
      registration_open: true,
      registration_deadline: "",
      min_credit_units: "12",
      max_credit_units: "24",
    },
    onSubmit: ({ value }) =>
      createSemester.mutate({
        ...value,
        session: Number(value.session),
        registration_deadline: value.registration_deadline || null,
        min_credit_units: Number(value.min_credit_units),
        max_credit_units: Number(value.max_credit_units),
      }),
  });
  const enrollmentForm = useForm({
    defaultValues: { student: "", course: "", semester: "" },
    onSubmit: ({ value }) =>
      createEnrollment.mutate({
        student: Number(value.student),
        course: Number(value.course),
        semester: Number(value.semester),
      }),
  });

  const students = users.data?.filter((user) => user.role === "STUDENT") ?? [];
  const lecturers = users.data?.filter((user) => user.role === "LECTURER") ?? [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm text-muted-foreground">Super admin dashboard</p>
        <h1 className="text-2xl font-semibold">Setup</h1>
        <p className="text-sm text-muted-foreground">Manage users, academic calendars, courses, and enrollments.</p>
      </div>
      {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>New user</CardTitle></CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                userForm.handleSubmit();
              }}
            >
              <div className="grid grid-cols-2 gap-3">
                <userForm.Field name="first_name" children={(field) => (
                  <div className="space-y-2"><Label>First name</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
                )} />
                <userForm.Field name="last_name" children={(field) => (
                  <div className="space-y-2"><Label>Last name</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
                )} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <userForm.Field name="username" children={(field) => (
                  <div className="space-y-2"><Label>Username</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
                )} />
                <userForm.Field name="identifier" children={(field) => (
                  <div className="space-y-2"><Label>Identifier</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} placeholder="MAT001" /></div>
                )} />
              </div>
              <userForm.Field name="email" children={(field) => (
                <div className="space-y-2"><Label>Email</Label><Input type="email" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
              )} />
              <div className="grid grid-cols-2 gap-3">
                <userForm.Field name="role" children={(field) => (
                  <div className="space-y-2">
                    <Label>Role</Label>
                    <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={field.state.value} onChange={(e) => field.handleChange(e.target.value as Role)}>
                      <option value="STUDENT">Student</option><option value="LECTURER">Lecturer</option><option value="SUPER_ADMIN">Super admin</option>
                    </select>
                  </div>
                )} />
                <userForm.Field name="department" children={(field) => (
                  <div className="space-y-2">
                    <Label>Department</Label>
                    <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)}>
                      <option value="">None</option>
                      {departments.data?.map((department) => <option key={department.id} value={department.id}>{department.code}</option>)}
                    </select>
                  </div>
                )} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <userForm.Field name="level" children={(field) => (
                  <div className="space-y-2">
                    <Label>Student level</Label>
                    <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)}>
                      <option value="100">100</option><option value="200">200</option><option value="300">300</option><option value="400">400</option><option value="500">500</option>
                    </select>
                  </div>
                )} />
                <userForm.Field name="password" children={(field) => (
                  <div className="space-y-2"><Label>Temporary password</Label><Input type="password" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} placeholder="Leave blank for default" /></div>
                )} />
              </div>
              <Button type="submit" disabled={createUser.isPending}>Create user</Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>New academic session</CardTitle></CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                sessionForm.handleSubmit();
              }}
            >
              <sessionForm.Field name="session" children={(field) => (
                <div className="space-y-2"><Label>Session</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} placeholder="2025/2026" /></div>
              )} />
              <sessionForm.Field name="is_active" children={(field) => (
                <label className="flex items-center gap-2 text-sm"><Input type="checkbox" className="w-4" checked={field.state.value} onChange={(e) => field.handleChange(e.target.checked)} /> Active session</label>
              )} />
              <Button type="submit" disabled={createSession.isPending}>Create session</Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>New semester</CardTitle></CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                semesterForm.handleSubmit();
              }}
            >
              <semesterForm.Field name="session" children={(field) => (
                <div className="space-y-2">
                  <Label>Session</Label>
                  <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)}>
                    <option value="">Select session</option>
                    {sessions.data?.map((session) => <option key={session.id} value={session.id}>{session.session}</option>)}
                  </select>
                </div>
              )} />
              <div className="grid grid-cols-2 gap-3">
                <semesterForm.Field name="name" children={(field) => (
                  <div className="space-y-2">
                    <Label>Semester</Label>
                    <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)}>
                      <option value="FIRST">First</option><option value="SECOND">Second</option>
                    </select>
                  </div>
                )} />
                <semesterForm.Field name="registration_deadline" children={(field) => (
                  <div className="space-y-2"><Label>Registration deadline</Label><Input type="date" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
                )} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <semesterForm.Field name="min_credit_units" children={(field) => (
                  <div className="space-y-2"><Label>Min units</Label><Input type="number" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
                )} />
                <semesterForm.Field name="max_credit_units" children={(field) => (
                  <div className="space-y-2"><Label>Max units</Label><Input type="number" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
                )} />
              </div>
              <div className="flex flex-wrap gap-6">
                <semesterForm.Field name="is_active" children={(field) => (
                  <label className="flex items-center gap-2 text-sm"><Input type="checkbox" className="w-4" checked={field.state.value} onChange={(e) => field.handleChange(e.target.checked)} /> Active semester</label>
                )} />
                <semesterForm.Field name="registration_open" children={(field) => (
                  <label className="flex items-center gap-2 text-sm"><Input type="checkbox" className="w-4" checked={field.state.value} onChange={(e) => field.handleChange(e.target.checked)} /> Registration open</label>
                )} />
              </div>
              <Button type="submit" disabled={createSemester.isPending}>Create semester</Button>
            </form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>New enrollment</CardTitle></CardHeader>
          <CardContent>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                enrollmentForm.handleSubmit();
              }}
            >
              <enrollmentForm.Field name="student" children={(field) => (
                <div className="space-y-2">
                  <Label>Student</Label>
                  <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)}>
                    <option value="">Select student</option>
                    {students.map((student) => <option key={student.id} value={student.id}>{student.identifier}</option>)}
                  </select>
                </div>
              )} />
              <enrollmentForm.Field name="course" children={(field) => (
                <div className="space-y-2">
                  <Label>Course</Label>
                  <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)}>
                    <option value="">Select course</option>
                    {courses.data?.map((course) => <option key={course.id} value={course.id}>{course.code}</option>)}
                  </select>
                </div>
              )} />
              <enrollmentForm.Field name="semester" children={(field) => (
                <div className="space-y-2">
                  <Label>Semester</Label>
                  <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)}>
                    <option value="">Select semester</option>
                    {semesters.data?.map((semester) => <option key={semester.id} value={semester.id}>{semester.session_name} {semester.name}</option>)}
                  </select>
                </div>
              )} />
              <Button type="submit" disabled={createEnrollment.isPending}>Create enrollment</Button>
            </form>
          </CardContent>
        </Card>
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Departments and courses</CardTitle></CardHeader>
          <CardContent>
            <form
              className="mb-4 grid grid-cols-2 gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                departmentForm.handleSubmit();
              }}
            >
              <departmentForm.Field name="name" children={(field) => (
                <div className="space-y-2"><Label>Department name</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
              )} />
              <departmentForm.Field name="code" children={(field) => (
                <div className="space-y-2"><Label>Department code</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} placeholder="CSC" /></div>
              )} />
              <departmentForm.Field name="college" children={(field) => (
                <div className="space-y-2"><Label>College</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} placeholder="BASIC SCIENCES" /></div>
              )} />
              <departmentForm.Field name="programme" children={(field) => (
                <div className="space-y-2"><Label>Programme</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} placeholder="BSc. COMPUTER SCIENCE" /></div>
              )} />
              <Button type="submit" disabled={createDepartment.isPending} className="col-span-2">Create department</Button>
            </form>
            <form
              className="space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                courseForm.handleSubmit();
              }}
            >
              <div className="grid grid-cols-2 gap-3">
                <courseForm.Field name="code" children={(field) => (
                  <div className="space-y-2"><Label>Code</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} placeholder="CSC 311" /></div>
                )} />
                <courseForm.Field name="title" children={(field) => (
                  <div className="space-y-2"><Label>Title</Label><Input value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
                )} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <courseForm.Field name="credit_unit" children={(field) => (
                  <div className="space-y-2"><Label>Credit unit</Label><Input type="number" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
                )} />
                <courseForm.Field name="level" children={(field) => (
                  <div className="space-y-2"><Label>Level</Label><Input type="number" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)} /></div>
                )} />
                <courseForm.Field name="semester_type" children={(field) => (
                  <div className="space-y-2">
                    <Label>Semester</Label>
                    <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)}>
                      <option value="FIRST">First</option><option value="SECOND">Second</option>
                    </select>
                  </div>
                )} />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <courseForm.Field name="course_type" children={(field) => (
                  <div className="space-y-2">
                    <Label>Course status</Label>
                    <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)}>
                      <option value="CORE">CORE/COMPULSORY</option><option value="ELECTIVE">ELECTIVE</option>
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
                <courseForm.Field name="lecturer" children={(field) => (
                  <div className="space-y-2">
                    <Label>Lecturer</Label>
                    <select className="h-10 w-full rounded-md border bg-background px-3 text-sm" value={field.state.value} onChange={(e) => field.handleChange(e.target.value)}>
                      <option value="">Unassigned</option>
                      {lecturers.map((lecturer) => <option key={lecturer.id} value={lecturer.id}>{lecturer.identifier}</option>)}
                    </select>
                  </div>
                )} />
              </div>
              <Button type="submit" disabled={createCourse.isPending}>Create course</Button>
            </form>
          </CardContent>
        </Card>
        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Users</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {users.data?.map((user) => (
                <div key={user.id} className="flex justify-between border-b pb-2">
                  <span>{user.identifier} · {user.first_name} {user.last_name}</span>
                  <span className="text-muted-foreground">{user.role_display}{user.is_active ? "" : " · disabled"}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Sessions and semesters</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {sessions.data?.map((session) => (
                <div key={session.id} className="flex justify-between border-b pb-2">
                  <span>{session.session}</span><span className="text-muted-foreground">{session.is_active ? "active" : "inactive"}</span>
                </div>
              ))}
              {semesters.data?.map((semester) => (
                <div key={semester.id} className="flex justify-between border-b pb-2">
                  <span>{semester.session_name} {semester.name}</span><span className="text-muted-foreground">{semester.is_active ? "active" : "inactive"}</span>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Enrollments</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-sm">
              {enrollments.data?.map((enrollment) => (
                <div key={enrollment.id} className="flex justify-between border-b pb-2">
                  <span>{enrollment.student_identifier} · {enrollment.course_code}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}