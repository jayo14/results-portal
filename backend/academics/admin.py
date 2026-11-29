from django.contrib import admin

from .models import AcademicSession, Course, Department, Enrollment, Semester

admin.site.register([Department, AcademicSession, Semester, Course, Enrollment])