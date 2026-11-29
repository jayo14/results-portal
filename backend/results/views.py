from django.db import transaction
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from academics.models import Course, Semester
from accounts.permissions import IsLecturer, IsStudent, IsSuperAdmin

from .models import Result
from .serializers import BulkScoreUpdateSerializer, ResultSerializer
from .services import submit_course_results, update_result_scores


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


class AdminPendingResultsView(APIView):
    permission_classes = [IsAuthenticated, IsSuperAdmin]

    def get(self, request):
        results = Result.objects.filter(status=Result.Status.SUBMITTED).select_related(
            "enrollment__course", "enrollment__student"
        )
        return Response(ResultSerializer(results, many=True).data)