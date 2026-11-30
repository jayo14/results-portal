from decimal import Decimal, InvalidOperation

from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from academics.models import AcademicSession, Course, Enrollment, Semester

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


def get_available_courses_for_student(student, semester):
    if not student.department_id:
        return Course.objects.none()

    base_q = Q(department=student.department, semester_type=semester.name)
    if student.level:
        failed_course_ids = (
            Result.objects.filter(
                enrollment__student=student,
                status=Result.Status.PUBLISHED,
                grade="F",
            )
            .values_list("enrollment__course_id", flat=True)
        )
        passed_course_ids = (
            Result.objects.filter(
                enrollment__student=student,
                status=Result.Status.PUBLISHED,
            )
            .exclude(grade="F")
            .values_list("enrollment__course_id", flat=True)
        )
        carryover_ids = set(failed_course_ids) - set(passed_course_ids)
        base_q &= Q(level=student.level) | Q(id__in=carryover_ids)

    return Course.objects.filter(base_q).select_related("department", "lecturer").distinct().order_by("level", "code")


@transaction.atomic
def sync_student_registration(student, semester, course_ids):
    if not semester.registration_open:
        raise ValueError("Course registration is currently closed for this semester.")
    if semester.registration_deadline and timezone.localdate() > semester.registration_deadline:
        raise ValueError("The course registration deadline has passed.")

    available = {c.id: c for c in get_available_courses_for_student(student, semester)}
    unique_ids = list(dict.fromkeys(course_ids))
    invalid = [cid for cid in unique_ids if cid not in available]
    if invalid:
        raise ValueError("One or more selected courses are not available for registration.")

    total_units = sum(available[cid].credit_unit for cid in unique_ids)
    if total_units < semester.min_credit_units:
        raise ValueError(f"Minimum credit units required is {semester.min_credit_units} (selected {total_units}).")
    if total_units > semester.max_credit_units:
        raise ValueError(f"Maximum credit units allowed is {semester.max_credit_units} (selected {total_units}).")

    existing = {
        e.course_id: e
        for e in Enrollment.objects.filter(student=student, semester=semester).select_related("course", "result")
    }

    for cid, enrollment in existing.items():
        if cid not in unique_ids:
            result = getattr(enrollment, "result", None)
            if result and (
                result.status != Result.Status.DRAFT
                or result.ca_score is not None
                or result.exam_score is not None
            ):
                raise ValueError(f"Cannot drop {enrollment.course.code} after scores have been entered or submitted.")
            enrollment.delete()

    for cid in unique_ids:
        if cid not in existing:
            Enrollment.objects.create(student=student, course=available[cid], semester=semester)

    return Enrollment.objects.filter(student=student, semester=semester).select_related("course", "result")


def build_student_transcript(student, semester_id=None):
    from .serializers import ResultSerializer

    qs = (
        Result.objects.filter(enrollment__student=student, status=Result.Status.PUBLISHED)
        .select_related("enrollment__course__department", "enrollment__semester__session", "approved_by")
        .order_by(
            "enrollment__semester__session__session",
            "enrollment__semester__name",
            "enrollment__course__level",
            "enrollment__course__code",
        )
    )
    if semester_id:
        qs = qs.filter(enrollment__semester_id=semester_id)

    all_results = list(qs)
    grouped = {}
    for res in all_results:
        sem = res.enrollment.semester
        lvl = res.enrollment.course.level
        key = (sem.session.session, sem.name, lvl, sem.id)
        if key not in grouped:
            grouped[key] = {"semester": sem, "level": lvl, "items": []}
        grouped[key]["items"].append(res)

    groups = []
    for (_, _, lvl, _), bucket in grouped.items():
        sem = bucket["semester"]
        items = bucket["items"]
        units = sum(r.enrollment.course.credit_unit for r in items)
        points = sum(
            (Decimal(r.enrollment.course.credit_unit) * (r.grade_point or Decimal("0")) for r in items),
            Decimal("0"),
        )
        gpa = (points / Decimal(units)).quantize(Decimal("0.01")) if units else Decimal("0.00")
        cgpa = cgpa_for_student(student, sem)
        outstandings = [r.enrollment.course.code for r in items if r.grade == "F"]
        standing = "Good Standing" if cgpa >= Decimal("1.50") else "Probation"
        groups.append(
            {
                "level": lvl,
                "semester_id": sem.id,
                "session": sem.session.session,
                "semester_name": sem.name,
                "total_units": units,
                "total_points": str(points.quantize(Decimal("0.01"))),
                "gpa": str(gpa),
                "cgpa": str(cgpa),
                "outstandings": outstandings,
                "academic_standing": standing,
                "results": ResultSerializer(items, many=True).data,
            }
        )

    active_session = AcademicSession.objects.filter(is_active=True).first()
    active_semester = Semester.objects.filter(is_active=True).select_related("session").first()
    selected_semester = Semester.objects.filter(id=semester_id).select_related("session").first() if semester_id else None

    return {
        "student": {
            "identifier": student.identifier,
            "name": f"{student.first_name} {student.last_name}".strip() or student.identifier,
            "college": student.department.college if student.department else "",
            "department": student.department.name if student.department else "",
            "programme": student.department.programme if student.department else "",
            "current_level": student.level,
            "current_session": active_session.session if active_session else None,
            "current_semester": active_semester.name if active_semester else None,
        },
        "groups": groups,
        "results": ResultSerializer(all_results, many=True).data,
        "gpa": str(gpa_for_student(student, selected_semester)),
        "cgpa": str(cgpa_for_student(student, selected_semester)),
    }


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


def get_available_courses_for_student(student, semester):
    if not student.department_id:
        return Course.objects.none()

    base_q = Q(department=student.department, semester_type=semester.name)
    if student.level:
        failed_course_ids = (
            Result.objects.filter(
                enrollment__student=student,
                status=Result.Status.PUBLISHED,
                grade="F",
            )
            .values_list("enrollment__course_id", flat=True)
        )
        passed_course_ids = (
            Result.objects.filter(
                enrollment__student=student,
                status=Result.Status.PUBLISHED,
            )
            .exclude(grade="F")
            .values_list("enrollment__course_id", flat=True)
        )
        carryover_ids = set(failed_course_ids) - set(passed_course_ids)
        base_q &= Q(level=student.level) | Q(id__in=carryover_ids)

    return Course.objects.filter(base_q).select_related("department", "lecturer").distinct().order_by("level", "code")


@transaction.atomic
def sync_student_registration(student, semester, course_ids):
    if not semester.registration_open:
        raise ValueError("Course registration is currently closed for this semester.")
    if semester.registration_deadline and timezone.localdate() > semester.registration_deadline:
        raise ValueError("The course registration deadline has passed.")

    available = {c.id: c for c in get_available_courses_for_student(student, semester)}
    unique_ids = list(dict.fromkeys(course_ids))
    invalid = [cid for cid in unique_ids if cid not in available]
    if invalid:
        raise ValueError("One or more selected courses are not available for registration.")

    total_units = sum(available[cid].credit_unit for cid in unique_ids)
    if total_units < semester.min_credit_units:
        raise ValueError(f"Minimum credit units required is {semester.min_credit_units} (selected {total_units}).")
    if total_units > semester.max_credit_units:
        raise ValueError(f"Maximum credit units allowed is {semester.max_credit_units} (selected {total_units}).")

    existing = {
        e.course_id: e
        for e in Enrollment.objects.filter(student=student, semester=semester).select_related("course", "result")
    }

    for cid, enrollment in existing.items():
        if cid not in unique_ids:
            result = getattr(enrollment, "result", None)
            if result and (
                result.status != Result.Status.DRAFT
                or result.ca_score is not None
                or result.exam_score is not None
            ):
                raise ValueError(f"Cannot drop {enrollment.course.code} after scores have been entered or submitted.")
            enrollment.delete()

    for cid in unique_ids:
        if cid not in existing:
            Enrollment.objects.create(student=student, course=available[cid], semester=semester)

    return Enrollment.objects.filter(student=student, semester=semester).select_related("course", "result")


def build_student_transcript(student, semester_id=None):
    from .serializers import ResultSerializer

    qs = (
        Result.objects.filter(enrollment__student=student, status=Result.Status.PUBLISHED)
        .select_related("enrollment__course__department", "enrollment__semester__session", "approved_by")
        .order_by(
            "enrollment__semester__session__session",
            "enrollment__semester__name",
            "enrollment__course__level",
            "enrollment__course__code",
        )
    )
    if semester_id:
        qs = qs.filter(enrollment__semester_id=semester_id)

    all_results = list(qs)
    grouped = {}
    for res in all_results:
        sem = res.enrollment.semester
        lvl = res.enrollment.course.level
        key = (sem.session.session, sem.name, lvl, sem.id)
        if key not in grouped:
            grouped[key] = {"semester": sem, "level": lvl, "items": []}
        grouped[key]["items"].append(res)

    groups = []
    for (_, _, lvl, _), bucket in grouped.items():
        sem = bucket["semester"]
        items = bucket["items"]
        units = sum(r.enrollment.course.credit_unit for r in items)
        points = sum(
            (Decimal(r.enrollment.course.credit_unit) * (r.grade_point or Decimal("0")) for r in items),
            Decimal("0"),
        )
        gpa = (points / Decimal(units)).quantize(Decimal("0.01")) if units else Decimal("0.00")
        cgpa = cgpa_for_student(student, sem)
        outstandings = [r.enrollment.course.code for r in items if r.grade == "F"]
        standing = "Good Standing" if cgpa >= Decimal("1.50") else "Probation"
        groups.append(
            {
                "level": lvl,
                "semester_id": sem.id,
                "session": sem.session.session,
                "semester_name": sem.name,
                "total_units": units,
                "total_points": str(points.quantize(Decimal("0.01"))),
                "gpa": str(gpa),
                "cgpa": str(cgpa),
                "outstandings": outstandings,
                "academic_standing": standing,
                "results": ResultSerializer(items, many=True).data,
            }
        )

    active_session = AcademicSession.objects.filter(is_active=True).first()
    active_semester = Semester.objects.filter(is_active=True).select_related("session").first()
    selected_semester = Semester.objects.filter(id=semester_id).select_related("session").first() if semester_id else None

    return {
        "student": {
            "identifier": student.identifier,
            "name": f"{student.first_name} {student.last_name}".strip() or student.identifier,
            "college": student.department.college if student.department else "",
            "department": student.department.name if student.department else "",
            "programme": student.department.programme if student.department else "",
            "current_level": student.level,
            "current_session": active_session.session if active_session else None,
            "current_semester": active_semester.name if active_semester else None,
        },
        "groups": groups,
        "results": ResultSerializer(all_results, many=True).data,
        "gpa": str(gpa_for_student(student, selected_semester)),
        "cgpa": str(cgpa_for_student(student, selected_semester)),
    }