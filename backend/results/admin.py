from django.contrib import admin

from .models import Result, ScoreAuditLog

admin.site.register([Result, ScoreAuditLog])