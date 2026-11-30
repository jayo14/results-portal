export type Role = "SUPER_ADMIN" | "LECTURER" | "STUDENT";

export interface User {
  id: number;
  username: string;
  identifier: string;
  email: string;
  first_name: string;
  last_name: string;
  role: Role;
  role_display: string;
  department: number | null;
  is_active: boolean;
}

export interface Department {
  id: number;
  name: string;
  code: string;
}

export interface AcademicSession {
  id: number;
  session: string;
  is_active: boolean;
}

export interface Semester {
  id: number;
  session: number;
  session_name: string;
  name: "FIRST" | "SECOND";
  is_active: boolean;
}

export interface Course {
  id: number;
  code: string;
  title: string;
  credit_unit: number;
  level: number;
  semester_type: "FIRST" | "SECOND";
  department: number;
  department_name?: string;
  lecturer: number | null;
  lecturer_identifier?: string | null;
  result_count?: number;
  draft_count?: number;
  submitted_count?: number;
  published_count?: number;
}

export interface ResultRow {
  id: number;
  student_identifier: string;
  student_name: string;
  course_code: string;
  course_title: string;
  credit_unit: number;
  semester: number;
  ca_score: string | null;
  exam_score: string | null;
  total_score: string | null;
  grade: string;
  grade_point: string | null;
  status: "DRAFT" | "SUBMITTED" | "PUBLISHED";
  approved_by: string | null;
  updated_at: string;
}

export interface Transcript {
  results: ResultRow[];
  gpa: string;
  cgpa: string;
}

export interface Enrollment {
  id: number;
  student: number;
  student_identifier?: string;
  course: number;
  course_code?: string;
  semester: number;
}

export interface ApprovalCourse extends Course {
  submitted_count?: number;
}

export interface AdminSummary {
  departments: number;
  courses: number;
  lecturers: number;
  students: number;
  draft_results: number;
  pending_results: number;
  published_results: number;
  active_session: string | null;
  active_semester: string | null;
}

export interface AuditLogItem {
  id: number;
  course_code: string;
  student_identifier: string;
  changed_by: string;
  old_ca: string | null;
  new_ca: string | null;
  old_exam: string | null;
  new_exam: string | null;
  changed_at: string;
}