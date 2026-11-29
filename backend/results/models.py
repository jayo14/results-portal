from django.conf import settings
from django.core.exceptions import ValidationError
from django.db import models

from academics.models import Enrollment


class Result(models.Model):
    class Status(models.TextChoices):
        DRAFT = "DRAFT", "Draft"
        SUBMITTED = "SUBMITTED", "Submitted"
        PUBLISHED = "PUBLISHED", "Published"

    enrollment = models.OneToOneField(Enrollment, on_delete=models.CASCADE, related_name="result")
    ca_score = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    exam_score = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    total_score = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    grade = models.CharField(max_length=2, blank=True)
    grade_point = models.DecimalField(max_digits=3, decimal_places=2, null=True, blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.DRAFT)
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="approved_results",
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["enrollment__course__code", "enrollment__student__identifier"]

    def clean(self):
        if self.ca_score is not None and not 0 <= self.ca_score <= 30:
            raise ValidationError("CA score must be between 0 and 30.")
        if self.exam_score is not None and not 0 <= self.exam_score <= 70:
            raise ValidationError("Exam score must be between 0 and 70.")

    def __str__(self):
        return f"{self.enrollment.course.code} / {self.enrollment.student.identifier}"


class ScoreAuditLog(models.Model):
    result = models.ForeignKey(Result, on_delete=models.CASCADE, related_name="audit_logs")
    changed_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        on_delete=models.SET_NULL,
        related_name="score_changes",
    )
    old_ca = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    new_ca = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    old_exam = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    new_exam = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-timestamp"]