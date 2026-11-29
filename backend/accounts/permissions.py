from rest_framework.permissions import BasePermission


class IsSuperAdmin(BasePermission):
    message = "Super-admin access required."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_super_admin)


class IsLecturer(BasePermission):
    message = "Lecturer access required."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_lecturer)


class IsStudent(BasePermission):
    message = "Student access required."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_student)


class IsSuperAdminOrLecturer(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_super_admin or request.user.is_lecturer)
        )