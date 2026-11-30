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
  level?: number | null;
  department: number | null;
  department_name?: string | null;
  college?: string;
  programme?: string;
  is_active: boolean;
}

export interface Department {
  id: number;
  name: string;
  code: string;
  college?: string;
  programme?: string;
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
  registration_open?: boolean;
  registration_deadline?: string | null;
  min_credit_units?: number;
  max_credit_units?: number;
}

export interface Course {
  id: number;
  code: string;
  title: string;
  credit_unit: number;
  level: number;
  semester_type: "FIRST" | "SECOND";
  course_type?: "CORE" | "ELECTIVE";
  course_type_display?: string;
  elective_group?: string;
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
  course_type?: "CORE" | "ELECTIVE";
  course_type_display?: string;
  semester: number;
  ca_score: string | null;
  exam_score: string | null;
  total_score: string | null;
  grade: string;
  grade_point: string | null;
  weighted_point?: string | null;
  status: "DRAFT" | "SUBMITTED" | "PUBLISHED";
  approved_by: string | null;
  updated_at: string;
}

export interface TranscriptStudentMeta {
  identifier: string;
  name: string;
  college: string;
  department: string;
  programme: string;
  current_level: number | null;
  current_session: string | null;
  current_semester: string | null;
}

export interface TranscriptGroup {
  level: number;
  semester_id: number;
  session: string;
  semester_name: "FIRST" | "SECOND";
  total_units: number;
  total_points: string;
  gpa: string;
  cgpa: string;
  outstandings: string[];
  academic_standing: string;
  results: ResultRow[];
}

export interface Transcript {
  student?: TranscriptStudentMeta;
  groups?: TranscriptGroup[];
  results: ResultRow[];
  gpa: string;
  cgpa: string;
}

export interface RegisteredCourseItem extends Course {
  enrollment_id: number;
  can_drop: boolean;
}

export interface StudentRegistrationPayload {
  semester: {
    id: number;
    session: number;
    session_name: string;
    name: "FIRST" | "SECOND";
    registration_open: boolean;
    registration_deadline: string | null;
    min_credit_units: number;
    max_credit_units: number;
  } | null;
  available_courses: Course[];
  registered_courses: RegisteredCourseItem[];
  total_units: number;
}

export interface RegistrationHistoryGroup {
  semester_id: number;
  session: string;
  semester_name: "FIRST" | "SECOND";
  is_active: boolean;
  total_units: number;
  courses: Course[];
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