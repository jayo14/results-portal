from decimal import Decimal, InvalidOperation

from django.db.models import Q
from django.db import transaction

from .models import Result


def calculate_grade(total_score):
    if total_score is None:
        return "", None
    if total_score >= 70:
        return "A", Decimal("5.00")
    if total_score >= 60:
        return "B", Decimal("4.00")
    if total_score >= 50:
        return "C", Decimal("3.00")
    if total_score >= 45:
        return "D", Decimal("2.00")
    if total_score >= 40:
        return "E", Decimal("1.00")
    return "F", Decimal("0.00")


def compute_result_scores(ca_score, exam_score):
    if ca_score is None or exam_score is None:
        return None, "", None
    total = ca_score + exam_score
    grade, point = calculate_grade(total)
    return total, grade, point


def parse_score(value, label):
    if value is None or value == "":
        return None
    try:
        score = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        raise ValueError(f"{label} must be a number.")
    if not 0 <= score <= (30 if label == "CA score" else 70):
        raise ValueError(f"{label} must be between 0 and {30 if label == 'CA score' else 70}.")
    return score


@transaction.atomic
def update_result_scores(result, ca_score, exam_score, changed_by):
    if result.status == Result.Status.PUBLISHED:
        raise ValueError("Published results are locked and cannot be changed.")
    ca_score = parse_score(ca_score, "CA score")
    exam_score = parse_score(exam_score, "Exam score")
    old_ca = result.ca_score
    old_exam = result.exam_score
    total, grade, point = compute_result_scores(ca_score, exam_score)
    result.ca_score = ca_score
    result.exam_score = exam_score
    result.total_score = total
    result.grade = grade
    result.grade_point = point
    result.save(update_fields=["ca_score", "exam_score", "total_score", "grade", "grade_point", "updated_at"])
    if old_ca != ca_score or old_exam != exam_score:
        from .models import ScoreAuditLog

        ScoreAuditLog.objects.create(
            result=result,
            changed_by=changed_by,
            old_ca=old_ca,
            new_ca=ca_score,
            old_exam=old_exam,
            new_exam=exam_score,
        )
    return result


@transaction.atomic
def submit_course_results(course, changed_by):
    drafts = Result.objects.filter(enrollment__course=course, status=Result.Status.DRAFT).select_related("enrollment")
    count = 0
    for result in drafts:
        if result.ca_score is None or result.exam_score is None:
            raise ValueError(f"Missing scores for {result.enrollment.student.identifier}.")
        result.status = Result.Status.SUBMITTED
        result.save(update_fields=["status", "updated_at"])
        count += 1
    return count


@transaction.atomic
def publish_course_results(course, approved_by):
    submitted = Result.objects.filter(enrollment__course=course, status=Result.Status.SUBMITTED)
    count = submitted.update(status=Result.Status.PUBLISHED, approved_by=approved_by)
    return count


@transaction.atomic
def reject_course_results(course, rejected_by):
    submitted = Result.objects.filter(enrollment__course=course, status=Result.Status.SUBMITTED)
    count = submitted.update(status=Result.Status.DRAFT, approved_by=None)
    return count


def gpa_for_student(student, semester=None):
    query = Q(enrollment__student=student, status=Result.Status.PUBLISHED)
    if semester is not None:
        query &= Q(enrollment__semester=semester)
    results = Result.objects.filter(query).select_related("enrollment__course")
    credits = sum((r.enrollment.course.credit_unit for r in results), 0)
    if not credits:
        return Decimal("0.00")
    points = sum(
        (Decimal(r.enrollment.course.credit_unit) * (r.grade_point or Decimal("0")) for r in results),
        Decimal("0"),
    )
    return (points / Decimal(credits)).quantize(Decimal("0.01"))


def cgpa_for_student(student, semester=None):
    query = Q(enrollment__student=student, status=Result.Status.PUBLISHED)
    if semester is not None:
        session = semester.session
        query &= (
            Q(enrollment__semester__session__session__lt=session.session)
            | Q(enrollment__semester__session=session, enrollment__semester__name__lte=semester.name)
        )
    results = Result.objects.filter(query).select_related("enrollment__course")
    credits = sum((r.enrollment.course.credit_unit for r in results), 0)
    if not credits:
        return Decimal("0.00")
    points = sum(
        (Decimal(r.enrollment.course.credit_unit) * (r.grade_point or Decimal("0")) for r in results),
        Decimal("0"),
    )
    return (points / Decimal(credits)).quantize(Decimal("0.01"))