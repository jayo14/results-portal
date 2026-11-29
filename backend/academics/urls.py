from rest_framework.routers import DefaultRouter

from .views import (
    AdminCourseViewSet,
    AdminDepartmentViewSet,
    AdminEnrollmentViewSet,
    AdminSemesterViewSet,
    AdminSessionViewSet,
    AdminUserViewSet,
)

router = DefaultRouter()
router.register("departments", AdminDepartmentViewSet, basename="department")
router.register("sessions", AdminSessionViewSet, basename="session")
router.register("semesters", AdminSemesterViewSet, basename="semester")
router.register("courses", AdminCourseViewSet, basename="course")
router.register("users", AdminUserViewSet, basename="user")
router.register("enrollments", AdminEnrollmentViewSet, basename="enrollment")

urlpatterns = router.urls