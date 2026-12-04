from rest_framework import permissions

class IsSystemAdmin(permissions.BasePermission):
    """Allows access only to System Administrators."""
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == 'SYSTEM_ADMIN')

class IsDepartmentAdmin(permissions.BasePermission):
    """Allows access to Department/Faculty Administrators or System Administrators."""
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        return request.user.role in ['SYSTEM_ADMIN', 'DEPARTMENT_ADMIN']

class IsLecturer(permissions.BasePermission):
    """Allows access to Lecturers or Administrators."""
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        return request.user.role in ['SYSTEM_ADMIN', 'DEPARTMENT_ADMIN', 'LECTURER']

class IsStudent(permissions.BasePermission):
    """Allows access to Students."""
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == 'STUDENT')

class IsPrivacyOrAuditReviewer(permissions.BasePermission):
    """Allows read-only access to Audit/Privacy review team and System Admins."""
    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        return request.user.role in ['SYSTEM_ADMIN', 'PRIVACY_REVIEWER']
