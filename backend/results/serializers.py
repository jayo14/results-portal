from rest_framework import serializers

from .models import Result, ScoreAuditLog


class ResultSerializer(serializers.ModelSerializer):
    student_identifier = serializers.CharField(source="enrollment.student.identifier", read_only=True)
    student_name = serializers.SerializerMethodField()
    course_code = serializers.CharField(source="enrollment.course.code", read_only=True)
    course_title = serializers.CharField(source="enrollment.course.title", read_only=True)
    credit_unit = serializers.IntegerField(source="enrollment.course.credit_unit", read_only=True)
    semester = serializers.IntegerField(source="enrollment.semester_id", read_only=True)
    approved_by = serializers.CharField(source="approved_by.identifier", read_only=True, default=None)

    class Meta:
        model = Result
        fields = (
            "id",
            "student_identifier",
            "student_name",
            "course_code",
            "course_title",
            "credit_unit",
            "semester",
            "ca_score",
            "exam_score",
            "total_score",
            "grade",
            "grade_point",
            "status",
            "approved_by",
            "updated_at",
        )

    def get_student_name(self, obj):
        return f"{obj.enrollment.student.first_name} {obj.enrollment.student.last_name}".strip()


class ScoreUpdateSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    ca_score = serializers.DecimalField(max_digits=5, decimal_places=2)
    exam_score = serializers.DecimalField(max_digits=5, decimal_places=2)


class BulkScoreUpdateSerializer(serializers.Serializer):
    results = ScoreUpdateSerializer(many=True)


class AuditLogSerializer(serializers.ModelSerializer):
    changed_by = serializers.CharField(source="changed_by.identifier", read_only=True, default=None)

    class Meta:
        model = ScoreAuditLog
        fields = "__all__"