from django.urls import path
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated

from accounts.permissions import IsStudent
from academics.models import Semester
from .serializers import ResultSerializer
from .services import cgpa_for_student, gpa_for_student
from .views import StudentResultsView, StudentSemestersView


class StudentTranscriptView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        semester_id = request.query_params.get("semester_id")
        semester = Semester.objects.filter(id=semester_id).first() if semester_id else None
        from .models import Result

        results = Result.objects.filter(
            enrollment__student=request.user,
            status=Result.Status.PUBLISHED,
        ).select_related("enrollment__course", "enrollment__semester")
        if semester:
            results = results.filter(enrollment__semester=semester)
        return Response(
            {
                "results": ResultSerializer(results, many=True).data,
                "gpa": str(gpa_for_student(request.user, semester)),
                "cgpa": str(cgpa_for_student(request.user, semester)),
            }
        )


urlpatterns = [
    path("results/", StudentResultsView.as_view(), name="student-results"),
    path("semesters/", StudentSemestersView.as_view(), name="student-semesters"),
    path("transcript/", StudentTranscriptView.as_view(), name="student-transcript"),
]