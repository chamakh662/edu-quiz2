
from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsTeacherOrReadOnly(BasePermission):

    def has_permission(self, request, view):
        user = request.user

        # Autoriser tout le monde à consulter
        if request.method in SAFE_METHODS:
            return True

        # Les modifications nécessitent une authentification
        if not user or not user.is_authenticated:
            return False

        # Seuls les enseignants peuvent modifier
        return (
            user.is_staff
            or getattr(user, 'role', None) == 'ENSEIGNANTE'
        )
