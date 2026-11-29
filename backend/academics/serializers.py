from rest_framework import serializers

from accounts.models import User

from .models import AcademicSession, Course, Department, Enrollment, Semester


class DepartmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Department
        fields = "__all__"


class AcademicSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicSession
        fields = "__all__"


class SemesterSerializer(serializers.ModelSerializer):
    session_name = serializers.CharField(source="session.session", read_only=True)

    class Meta:
        model = Semester
        fields = "__all__"


class CourseSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(source="department.name", read_only=True)
    lecturer_identifier = serializers.CharField(source="lecturer.identifier", read_only=True, default=None)

    class Meta:
        model = Course
        fields = "__all__"


class EnrollmentSerializer(serializers.ModelSerializer):
    student_identifier = serializers.CharField(source="student.identifier", read_only=True)
    course_code = serializers.CharField(source="course.code", read_only=True)

    class Meta:
        model = Enrollment
        fields = "__all__"


class UserChoiceSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "identifier", "first_name", "last_name", "role", "department")