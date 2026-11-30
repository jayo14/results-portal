from django.db import connection
from django.http import JsonResponse


def health_check(request):
    """Liveness/readiness probe for container platforms and load balancers."""
    try:
        connection.ensure_connection()
    except Exception:
        return JsonResponse({"status": "unhealthy", "database": "unreachable"}, status=503)
    return JsonResponse({"status": "ok", "database": "reachable"})
