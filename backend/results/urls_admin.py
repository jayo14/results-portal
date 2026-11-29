from django.urls import path

from .views import AdminPendingResultsView

urlpatterns = [
    path("results/pending/", AdminPendingResultsView.as_view(), name="admin-pending-results"),
]