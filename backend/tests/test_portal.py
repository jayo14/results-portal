from decimal import Decimal

import pytest
from rest_framework.test import APIClient

from academics.models import AcademicSession, Course, Department, Enrollment, Semester
from accounts.models import User
from results.models import Result, ScoreAuditLog
from results.services import cgpa_for_student, gpa_for_student, publish_course_results, update_result_scores


@pytest.fixture
def department(db):
    return Department.objects.create(name="Computer Science", code="CSC")


@pytest.fixture
def session(db):
    return AcademicSession.objects.create(session="2025/2026", is_active=True)


@pytest.fixture
def semester(db, session):
    return Semester.objects.create(session=session, name=Semester.Name.FIRST, is_active=True)


@pytest.fixture
def admin_user(db, department):
    return User.objects.create_user(
        username="admin1",
        identifier="STF001",
        email="admin@example.com",
        password="Pass12345!",
        role=User.Role.SUPER_ADMIN,
        department=department,
        is_staff=True,
    )


@pytest.fixture
def lecturer(db, department):
    return User.objects.create_user(
        username="lect1",
        identifier="STF002",
        email="lect@example.com",
        password="Pass12345!",
        role=User.Role.LECTURER,
        department=department,
    )


@pytest.fixture
def student(db, department):
    return User.objects.create_user(
        username="stud1",
        identifier="MAT001",
        email="stud@example.com",
        password="Pass12345!",
        role=User.Role.STUDENT,
        department=department,
    )


@pytest.fixture
def course(db, department, lecturer):
    return Course.objects.create(
        code="CSC 311",
        title="Algorithms",
        credit_unit=3,
        level=300,
        semester_type=Semester.Name.FIRST,
        department=department,
        lecturer=lecturer,
    )


@pytest.fixture
def enrollment(db, student, course, semester):
    return Enrollment.objects.create(student=student, course=course, semester=semester)


def auth_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def test_login_with_identifier_and_cookie(admin_user):
    client = APIClient()
    response = client.post("/api/auth/login/", {"identifier": "STF001", "password": "Pass12345!"}, format="json")
    assert response.status_code == 200
    assert "access" in response.cookies
    assert "refresh" in response.cookies


def test_admin_only_course_setup(admin_user, lecturer, course):
    response = auth_client(lecturer).post(
        "/api/admin/courses/",
        {
            "code": "CSC 312",
            "title": "Databases",
            "credit_unit": 3,
            "level": 300,
            "semester_type": "FIRST",
            "department": course.department_id,
        },
        format="json",
    )
    assert response.status_code == 403
    assert auth_client(admin_user).get("/api/admin/courses/").status_code == 200


def test_lecturer_cannot_read_other_course(lecturer, course, admin_user):
    course.lecturer = admin_user
    course.save()
    response = auth_client(lecturer).get(f"/api/lecturer/courses/{course.id}/results/")
    assert response.status_code == 404


def test_grading_and_audit_log(enrollment, lecturer):
    result = Result.objects.create(enrollment=enrollment)
    update_result_scores(result, Decimal("20"), Decimal("55"), lecturer)
    result.refresh_from_db()
    assert result.total_score == Decimal("75")
    assert result.grade == "A"
    assert result.grade_point == Decimal("5.00")
    assert ScoreAuditLog.objects.filter(result=result, changed_by=lecturer).count() == 1


def test_submit_then_publish_locks_results(enrollment, lecturer, admin_user):
    result = Result.objects.create(enrollment=enrollment, ca_score=20, exam_score=50)
    result.refresh_from_db()
    lecturer_client = auth_client(lecturer)
    response = lecturer_client.post(f"/api/lecturer/courses/{enrollment.course_id}/submit/")
    assert response.status_code == 200
    result.refresh_from_db()
    assert result.status == Result.Status.SUBMITTED
    publish_course_results(enrollment.course, admin_user)
    result.refresh_from_db()
    assert result.status == Result.Status.PUBLISHED
    with pytest.raises(ValueError):
        update_result_scores(result, Decimal("10"), Decimal("20"), admin_user)


def test_gpa_and_cgpa_use_published_results(enrollment, admin_user):
    Result.objects.create(
        enrollment=enrollment,
        ca_score=25,
        exam_score=60,
        total_score=85,
        grade="A",
        grade_point=Decimal("5.00"),
        status=Result.Status.PUBLISHED,
    )
    assert gpa_for_student(enrollment.student) == Decimal("5.00")
    assert cgpa_for_student(enrollment.student, enrollment.semester) == Decimal("5.00")


def test_student_only_sees_published_results(enrollment, student):
    Result.objects.create(enrollment=enrollment, ca_score=10, exam_score=20, status=Result.Status.DRAFT)
    response = auth_client(student).get("/api/student/results/")
    assert response.status_code == 200
    assert response.json() == []