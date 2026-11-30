from django.urls import path
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.permissions import IsStudent

from .services import build_student_transcript
from .views import (
    StudentRegistrationHistoryView,
    StudentRegistrationView,
    StudentResultsView,
    StudentSemestersView,
)


class StudentTranscriptView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]

    def get(self, request):
        semester_id = request.query_params.get("semester_id")
        return Response(build_student_transcript(request.user, semester_id=semester_id))


urlpatterns = [
    path("results/", StudentResultsView.as_view(), name="student-results"),
    path("semesters/", StudentSemestersView.as_view(), name="student-semesters"),
    path("transcript/", StudentTranscriptView.as_view(), name="student-transcript"),
    path("registration/", StudentRegistrationView.as_view(), name="student-registration"),
    path("registration/history/", StudentRegistrationHistoryView.as_view(), name="student-registration-history"),
]
