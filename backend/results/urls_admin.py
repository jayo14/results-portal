from django.urls import path

from .views import AdminAuditLogView, AdminPendingResultsView, AdminSummaryView

urlpatterns = [
    path("results/pending/", AdminPendingResultsView.as_view(), name="admin-pending-results"),
    path("summary/", AdminSummaryView.as_view(), name="admin-summary"),
    path("audit-logs/", AdminAuditLogView.as_view(), name="admin-audit-logs"),
]