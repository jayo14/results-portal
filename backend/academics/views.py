from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import User
from accounts.permissions import IsSuperAdmin
from accounts.serializers import UserSerializer

from .models import AcademicSession, Course, Department, Enrollment, Semester
from .serializers import (
    AcademicSessionSerializer,
    CourseSerializer,
    DepartmentSerializer,
    EnrollmentSerializer,
    SemesterSerializer,
)


class AdminDepartmentViewSet(viewsets.ModelViewSet):
    queryset = Department.objects.all()
    serializer_class = DepartmentSerializer
    permission_classes = [IsAuthenticated, IsSuperAdmin]


class AdminSessionViewSet(viewsets.ModelViewSet):
    queryset = AcademicSession.objects.all()
    serializer_class = AcademicSessionSerializer
    permission_classes = [IsAuthenticated, IsSuperAdmin]


class AdminSemesterViewSet(viewsets.ModelViewSet):
    queryset = Semester.objects.select_related("session").all()
    serializer_class = SemesterSerializer
    permission_classes = [IsAuthenticated, IsSuperAdmin]


class AdminCourseViewSet(viewsets.ModelViewSet):
    queryset = Course.objects.select_related("department", "lecturer").all()
    serializer_class = CourseSerializer
    permission_classes = [IsAuthenticated, IsSuperAdmin]

    @action(detail=True, methods=["post"])
    def publish(self, request, pk=None):
        course = self.get_object()
        from results.services import publish_course_results

        count = publish_course_results(course, request.user)
        return Response({"published": count, "course": course.code})

    @action(detail=True, methods=["post"])
    def reject(self, request, pk=None):
        course = self.get_object()
        from results.services import reject_course_results

        count = reject_course_results(course, request.user)
        return Response({"returned_to_draft": count, "course": course.code})


class AdminUserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.select_related("department").all()
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated, IsSuperAdmin]


class AdminEnrollmentViewSet(viewsets.ModelViewSet):
    queryset = Enrollment.objects.select_related("student", "course", "semester").all()
    serializer_class = EnrollmentSerializer
    permission_classes = [IsAuthenticated, IsSuperAdmin]