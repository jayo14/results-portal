import { createFileRoute } from "@tanstack/react-router";

import { LecturerCourseResults } from "@/components/lecturer-course-results";

export const Route = createFileRoute("/lecturer/$courseId")({
  component: LecturerCourseResults,
});