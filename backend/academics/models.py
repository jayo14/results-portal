from django.core.exceptions import ValidationError
from django.db import models


class Department(models.Model):
    name = models.CharField(max_length=120, unique=True)
    code = models.CharField(max_length=12, unique=True)
    college = models.CharField(max_length=120, blank=True)
    programme = models.CharField(max_length=150, blank=True)

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return f"{self.name} ({self.code})"


class AcademicSession(models.Model):
    session = models.CharField(max_length=20, unique=True)
    is_active = models.BooleanField(default=False)

    class Meta:
        ordering = ["-session"]

    def clean(self):
        if self.is_active and AcademicSession.objects.filter(is_active=True).exclude(pk=self.pk).exists():
            raise ValidationError("Only one academic session can be active.")

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return self.session


class Semester(models.Model):
    class Name(models.TextChoices):
        FIRST = "FIRST", "First"
        SECOND = "SECOND", "Second"

    session = models.ForeignKey(AcademicSession, on_delete=models.CASCADE, related_name="semesters")
    name = models.CharField(max_length=10, choices=Name.choices)
    is_active = models.BooleanField(default=False)
    registration_open = models.BooleanField(default=True)
    registration_deadline = models.DateField(null=True, blank=True)
    min_credit_units = models.PositiveSmallIntegerField(default=12)
    max_credit_units = models.PositiveSmallIntegerField(default=24)

    class Meta:
        ordering = ["session", "name"]
        constraints = [
            models.UniqueConstraint(fields=["session", "name"], name="unique_session_semester"),
        ]

    def clean(self):
        if self.is_active and Semester.objects.filter(is_active=True).exclude(pk=self.pk).exists():
            raise ValidationError("Only one semester can be active.")

    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.session.session} {self.get_name_display()}"


class Course(models.Model):
    class CourseType(models.TextChoices):
        CORE = "CORE", "CORE/COMPULSORY COURSE"
        ELECTIVE = "ELECTIVE", "ELECTIVE"

    code = models.CharField(max_length=20)
    title = models.CharField(max_length=200)
    credit_unit = models.PositiveSmallIntegerField()
    level = models.PositiveSmallIntegerField(choices=[(i, str(i)) for i in range(100, 501, 100)])
    semester_type = models.CharField(max_length=10, choices=Semester.Name.choices)
    course_type = models.CharField(max_length=12, choices=CourseType.choices, default=CourseType.CORE)
    elective_group = models.CharField(max_length=80, blank=True)
    department = models.ForeignKey(Department, on_delete=models.CASCADE, related_name="courses")
    lecturer = models.ForeignKey(
        "accounts.User",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="courses",
        limit_choices_to={"role": "LECTURER"},
    )

    class Meta:
        ordering = ["code"]
        constraints = [
            models.UniqueConstraint(fields=["code", "level", "semester_type", "department"], name="unique_course_offering"),
        ]

    def __str__(self):
        return f"{self.code} {self.title}"


class Enrollment(models.Model):
    student = models.ForeignKey(
        "accounts.User",
        on_delete=models.CASCADE,
        related_name="enrollments",
        limit_choices_to={"role": "STUDENT"},
    )
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="enrollments")
    semester = models.ForeignKey(Semester, on_delete=models.CASCADE, related_name="enrollments")

    class Meta:
        ordering = ["student__identifier", "course__code"]
        constraints = [
            models.UniqueConstraint(fields=["student", "course", "semester"], name="unique_enrollment"),
        ]

    def __str__(self):
        return f"{self.student.identifier} / {self.course.code} / {self.semester}"