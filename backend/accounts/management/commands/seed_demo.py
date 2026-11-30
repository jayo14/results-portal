from decimal import Decimal

from django.core.management.base import BaseCommand
from django.db import transaction

from academics.models import AcademicSession, Course, Department, Enrollment, Semester
from accounts.models import User
from results.models import Result
from results.services import publish_course_results, submit_course_results, update_result_scores

DEMO_PASSWORD = "password123"


class Command(BaseCommand):
    help = "Seed demo departments, sessions, users, courses, enrollments, and sample results."

    @transaction.atomic
    def handle(self, *args, **options):
        csc, _ = Department.objects.get_or_create(code="CSC", defaults={"name": "Computer Science"})
        mth, _ = Department.objects.get_or_create(code="MTH", defaults={"name": "Mathematics"})

        session, _ = AcademicSession.objects.get_or_create(
            session="2025/2026", defaults={"is_active": True}
        )
        first_sem, _ = Semester.objects.get_or_create(
            session=session, name=Semester.Name.FIRST, defaults={"is_active": True}
        )
        Semester.objects.get_or_create(
            session=session, name=Semester.Name.SECOND, defaults={"is_active": False}
        )

        admin = self._ensure_user("STF001", "admin1", "admin@portal.edu", User.Role.SUPER_ADMIN, csc, "Portal", "Admin", is_staff=True)
        lect1 = self._ensure_user("STF002", "lect1", "ada@portal.edu", User.Role.LECTURER, csc, "Ada", "Lovelace")
        lect2 = self._ensure_user("STF003", "lect2", "alan@portal.edu", User.Role.LECTURER, mth, "Alan", "Turing")

        stud1 = self._ensure_user("MAT001", "stud1", "student1@portal.edu", User.Role.STUDENT, csc, "Grace", "Hopper")
        stud2 = self._ensure_user("MAT002", "stud2", "student2@portal.edu", User.Role.STUDENT, csc, "Linus", "Torvalds")
        stud3 = self._ensure_user("MAT003", "stud3", "student3@portal.edu", User.Role.STUDENT, mth, "Katherine", "Johnson")
        self._ensure_user(
            "2001020304", "stud4", "student4@portal.edu", User.Role.STUDENT, csc, "Demo", "Student", level=300
        )

        csc311, _ = Course.objects.get_or_create(
            code="CSC 311",
            defaults={
                "title": "Data Structures & Algorithms",
                "credit_unit": 3,
                "level": 300,
                "semester_type": Semester.Name.FIRST,
                "department": csc,
                "lecturer": lect1,
            },
        )
        csc312, _ = Course.objects.get_or_create(
            code="CSC 312",
            defaults={
                "title": "Database Systems",
                "credit_unit": 3,
                "level": 300,
                "semester_type": Semester.Name.FIRST,
                "department": csc,
                "lecturer": lect1,
            },
        )
        mth301, _ = Course.objects.get_or_create(
            code="MTH 301",
            defaults={
                "title": "Linear Algebra",
                "credit_unit": 2,
                "level": 300,
                "semester_type": Semester.Name.FIRST,
                "department": mth,
                "lecturer": lect2,
            },
        )

        # Published course
        self._seed_score(stud1, csc311, first_sem, Decimal("24"), Decimal("54"), lect1)
        self._seed_score(stud2, csc311, first_sem, Decimal("18"), Decimal("44"), lect1)
        if Result.objects.filter(enrollment__course=csc311, status=Result.Status.DRAFT).exists():
            submit_course_results(csc311, lect1)
        if Result.objects.filter(enrollment__course=csc311, status=Result.Status.SUBMITTED).exists():
            publish_course_results(csc311, admin)

        # Submitted course (awaiting admin approval)
        self._seed_score(stud1, csc312, first_sem, Decimal("22"), Decimal("48"), lect1)
        self._seed_score(stud2, csc312, first_sem, Decimal("15"), Decimal("39"), lect1)
        if Result.objects.filter(enrollment__course=csc312, status=Result.Status.DRAFT).exists():
            submit_course_results(csc312, lect1)

        # Draft course (lecturer still editing)
        self._seed_score(stud1, mth301, first_sem, Decimal("20"), Decimal("40"), lect2)
        self._seed_score(stud3, mth301, first_sem, Decimal("26"), Decimal("60"), lect2)

        self.stdout.write(self.style.SUCCESS("Demo data seeded successfully."))
        self.stdout.write(f"Accounts (password: {DEMO_PASSWORD}):")
        self.stdout.write("  Super Admin: STF001")
        self.stdout.write("  Lecturer:    STF002, STF003")
        self.stdout.write("  Student:     2001020304, MAT001, MAT002, MAT003")

    def _ensure_user(self, identifier, username, email, role, department, first_name, last_name, is_staff=False, level=None):
        user, created = User.objects.get_or_create(
            identifier=identifier,
            defaults={
                "username": username,
                "email": email,
                "role": role,
                "department": department,
                "first_name": first_name,
                "last_name": last_name,
                "is_staff": is_staff,
                "level": level,
            },
        )
        # Keep demo credentials predictable when the command is re-run.
        user.set_password(DEMO_PASSWORD)
        if level is not None and user.level != level:
            user.level = level
            user.save(update_fields=["password", "level"])
        else:
            user.save(update_fields=["password"])
        return user

    def _seed_score(self, student, course, semester, ca, exam, lecturer):
        enrollment, _ = Enrollment.objects.get_or_create(
            student=student, course=course, semester=semester
        )
        result = Result.objects.get(enrollment=enrollment)
        if result.status == Result.Status.DRAFT and (result.ca_score is None or result.exam_score is None):
            update_result_scores(result, ca, exam, lecturer)
