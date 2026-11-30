from django.db import transaction
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from academics.models import AcademicSession, Course, Department, Enrollment, Semester
from academics.serializers import CourseSerializer
from accounts.models import User
from accounts.permissions import IsLecturer, IsStudent, IsSuperAdmin

from .models import Result, ScoreAuditLog
from .serializers import BulkScoreUpdateSerializer, ResultSerializer
from .services import (
    get_available_courses_for_student,
    submit_course_results,
    sync_student_registration,
    update_result_scores,
)


class LecturerCoursesView(APIView):
    permission_classes = [IsAuthenticated, IsLecturer]

    def get(self, request):
        courses = Course.objects.filter(lecturer=request.user).select_related("department")
        return Response(
            [
                {
                    "id": course.id,
                    "code": course.code,
                    "title": course.title,
                    "credit_unit": course.credit_unit,
                    "level": course.level,
                    "semester_type": course.semester_type,
                    "department": course.department.name,
                    "result_count": course.enrollments.count(),
                    "draft_count": course.enrollments.filter(result__status=Result.Status.DRAFT).count(),
                    "submitted_count": course.enrollments.filter(result__status=Result.Status.SUBMITTED).count(),
                    "published_count": course.enrollments.filter(result__status=Result.Status.PUBLISHED).count(),
                }
                for course in courses
            ]
        )


class LecturerCourseResultsView(APIView):
    permission_classes = [IsAuthenticated, IsLecturer]

    def get_course(self, request, course_id):
        return Course.objects.filter(id=course_id, lecturer=request.user).first()

    def get(self, request, course_id):
        course = self.get_course(request, course_id)
        if not course:
            return Response({"detail": "Course not found."}, status=404)
        results = Result.objects.filter(enrollment__course=course).select_related(
            "enrollment__student", "enrollment__course"
        )
        return Response(ResultSerializer(results, many=True).data)

    def patch(self, request, course_id):
        course = self.get_course(request, course_id)
        if not course:
            return Response({"detail": "Course not found."}, status=404)
        serializer = BulkScoreUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        results = {r.id: r for r in Result.objects.filter(enrollment__course=course).select_related("enrollment")}
        errors = []
        for item in serializer.validated_data["results"]:
            result = results.get(item["id"])
            if not result:
                errors.append({"id": item["id"], "detail": "Result not in course."})
                continue
            try:
                update_result_scores(result, item["ca_score"], item["exam_score"], request.user)
            except ValueError as exc:
                errors.append({"id": item["id"], "detail": str(exc)})
        if errors:
            return Response({"errors": errors}, status=status.HTTP_400_BAD_REQUEST)
        return Response({"updated": len(serializer.validated_data["results"])})


class LecturerUploadCSVView(APIView):
    permission_classes = [IsAuthenticated, IsLecturer]

    def post(self, request, course_id):
        course = Course.objects.filter(id=course_id, lecturer=request.user).first()
        if not course:
            return Response({"detail": "Course not found."}, status=404)
        upload = request.FILES.get("file")
        if not upload:
            return Response({"detail": "CSV file is required."}, status=400)
        text = upload.read().decode("utf-8-sig")
        import csv
        import io

        reader = csv.DictReader(io.StringIO(text))
        required = {"student_identifier", "ca_score", "exam_score"}
        if not required.issubset(set(reader.fieldnames or [])):
            return Response({"detail": "CSV must contain student_identifier, ca_score, exam_score."}, status=400)
        results = {
            r.enrollment.student.identifier: r
            for r in Result.objects.filter(enrollment__course=course).select_related("enrollment__student")
        }
        errors = []
        updated = 0
        with transaction.atomic():
            for row in reader:
                identifier = row["student_identifier"].strip()
                result = results.get(identifier)
                if not result:
                    errors.append({"row": row, "detail": "Student not enrolled in course."})
                    continue
                try:
                    update_result_scores(result, row["ca_score"], row["exam_score"], request.user)
                    updated += 1
                except (ValueError, TypeError) as exc:
                    errors.append({"row": row, "detail": str(exc)})
        return Response({"updated": updated, "errors": errors}, status=200 if not errors else 400)


class LecturerSubmitView(APIView):
    permission_classes = [IsAuthenticated, IsLecturer]

    def post(self, request, course_id):
        course = Course.objects.filter(id=course_id, lecturer=request.user).first()
        if not course:
            return Response({"detail": "Course not found."}, status=404)
        try:
            count = submit_course_results(course, request.user)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=400)
        return Response({"submitted": count})


class StudentResultsView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        query = Result.objects.filter(
            enrollment__student=request.user,
            status=Result.Status.PUBLISHED,
        ).select_related("enrollment__course", "enrollment__semester")
        semester_id = request.query_params.get("semester_id")
        if semester_id:
            query = query.filter(enrollment__semester_id=semester_id)
        return Response(ResultSerializer(query, many=True).data)


class StudentSemestersView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        semesters = Semester.objects.select_related("session").all()
        return Response(
            [
                {
                    "id": semester.id,
                    "session": semester.session_id,
                    "session_name": semester.session.session,
                    "name": semester.name,
                    "is_active": semester.is_active,
                }
                for semester in semesters
            ]
        )


class StudentRegistrationView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def _payload(self, student, semester):
        available = get_available_courses_for_student(student, semester)
        enrollments = (
            Enrollment.objects.filter(student=student, semester=semester)
            .select_related("course__department", "course__lecturer", "result")
            .order_by("course__code")
        )
        registered = []
        for enrollment in enrollments:
            result = getattr(enrollment, "result", None)
            can_drop = (
                result is None
                or (
                    result.status == Result.Status.DRAFT
                    and result.ca_score is None
                    and result.exam_score is None
                )
            )
            course_data = CourseSerializer(enrollment.course).data
            course_data["enrollment_id"] = enrollment.id
            course_data["can_drop"] = can_drop
            registered.append(course_data)

        return {
            "semester": {
                "id": semester.id,
                "session": semester.session_id,
                "session_name": semester.session.session,
                "name": semester.name,
                "registration_open": semester.registration_open,
                "registration_deadline": (
                    semester.registration_deadline.isoformat()
                    if semester.registration_deadline
                    else None
                ),
                "min_credit_units": semester.min_credit_units,
                "max_credit_units": semester.max_credit_units,
            },
            "available_courses": CourseSerializer(available, many=True).data,
            "registered_courses": registered,
            "total_units": sum(item["credit_unit"] for item in registered),
        }

    def get(self, request):
        semester = Semester.objects.filter(is_active=True).select_related("session").first()
        if not semester:
            return Response({"semester": None, "available_courses": [], "registered_courses": [], "total_units": 0})
        return Response(self._payload(request.user, semester))

    def post(self, request):
        semester = Semester.objects.filter(is_active=True).select_related("session").first()
        if not semester:
            return Response({"detail": "No active semester is open for registration."}, status=400)
        course_ids = request.data.get("course_ids")
        if not isinstance(course_ids, list) or not all(isinstance(cid, int) for cid in course_ids):
            return Response({"detail": "course_ids must be a list of course IDs."}, status=400)
        try:
            sync_student_registration(request.user, semester, course_ids)
        except ValueError as exc:
            return Response({"detail": str(exc)}, status=400)
        return Response(self._payload(request.user, semester))


class StudentRegistrationHistoryView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        enrollments = (
            Enrollment.objects.filter(student=request.user)
            .select_related("course__department", "semester__session")
            .order_by("-semester__session__session", "semester__name", "course__code")
        )
        grouped = {}
        for enrollment in enrollments:
            sem = enrollment.semester
            if sem.id not in grouped:
                grouped[sem.id] = {
                    "semester_id": sem.id,
                    "session": sem.session.session,
                    "semester_name": sem.name,
                    "is_active": sem.is_active,
                    "total_units": 0,
                    "courses": [],
                }
            course_data = CourseSerializer(enrollment.course).data
            grouped[sem.id]["courses"].append(course_data)
            grouped[sem.id]["total_units"] += enrollment.course.credit_unit

        return Response(list(grouped.values()))


class AdminPendingResultsView(APIView):
    permission_classes = [IsAuthenticated, IsSuperAdmin]

    def get(self, request):
        results = Result.objects.filter(status=Result.Status.SUBMITTED).select_related(
            "enrollment__course", "enrollment__student"
        )
        return Response(ResultSerializer(results, many=True).data)


class AdminSummaryView(APIView):
    permission_classes = [IsAuthenticated, IsSuperAdmin]

    def get(self, request):
        active_session = AcademicSession.objects.filter(is_active=True).first()
        active_semester = Semester.objects.filter(is_active=True).select_related("session").first()
        return Response(
            {
                "departments": Department.objects.count(),
                "courses": Course.objects.count(),
                "lecturers": User.objects.filter(role=User.Role.LECTURER).count(),
                "students": User.objects.filter(role=User.Role.STUDENT).count(),
                "draft_results": Result.objects.filter(status=Result.Status.DRAFT).count(),
                "pending_results": Result.objects.filter(status=Result.Status.SUBMITTED).count(),
                "published_results": Result.objects.filter(status=Result.Status.PUBLISHED).count(),
                "active_session": active_session.session if active_session else None,
                "active_semester": (
                    f"{active_semester.session.session} · {active_semester.get_name_display()}"
                    if active_semester
                    else None
                ),
            }
        )


class AdminAuditLogView(APIView):
    permission_classes = [IsAuthenticated, IsSuperAdmin]

    def get(self, request):
        logs = (
            ScoreAuditLog.objects.select_related(
                "result__enrollment__student",
                "result__enrollment__course",
                "changed_by",
            )
            .order_by("-timestamp")[:25]
        )
        return Response(
            [
                {
                    "id": log.id,
                    "course_code": log.result.enrollment.course.code,
                    "student_identifier": log.result.enrollment.student.identifier,
                    "changed_by": log.changed_by.identifier if log.changed_by else "system",
                    "old_ca": str(log.old_ca) if log.old_ca is not None else None,
                    "new_ca": str(log.new_ca) if log.new_ca is not None else None,
                    "old_exam": str(log.old_exam) if log.old_exam is not None else None,
                    "new_exam": str(log.new_exam) if log.new_exam is not None else None,
                    "changed_at": log.timestamp.isoformat(),
                }
                for log in logs
            ]
        )