from django.urls import path

from .views import LecturerCourseResultsView, LecturerCoursesView, LecturerSubmitView, LecturerUploadCSVView

urlpatterns = [
    path("courses/", LecturerCoursesView.as_view(), name="lecturer-courses"),
    path("courses/<int:course_id>/results/", LecturerCourseResultsView.as_view(), name="lecturer-results"),
    path("courses/<int:course_id>/results/upload-csv/", LecturerUploadCSVView.as_view(), name="lecturer-upload"),
    path("courses/<int:course_id>/submit/", LecturerSubmitView.as_view(), name="lecturer-submit"),
]