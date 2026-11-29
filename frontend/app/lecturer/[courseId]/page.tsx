"use client";

import { useParams } from "next/navigation";

import { LecturerCourseResults } from "@/components/lecturer-course-results";

export default function LecturerCoursePage() {
  const params = useParams<{ courseId: string }>();
  return <LecturerCourseResults courseId={params.courseId} />;
}