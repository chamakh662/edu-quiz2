from rest_framework import generics
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework_simplejwt.views import TokenObtainPairView

from ai_services.permissions import IsTeacher
from .models import User
from .serializers import (
    RegisterSerializer,
    UserSerializer,
    LoginSerializer,
    StudentAdminSerializer,
    ChangePasswordSerializer,
)


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class LoginView(TokenObtainPairView):
    serializer_class = LoginSerializer


class MeView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        return self.request.user


class ChangePasswordView(generics.GenericAPIView):
    """POST /api/auth/change-password/ {old_password, new_password}"""
    serializer_class = ChangePasswordSerializer
    permission_classes = [IsAuthenticated]

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save(update_fields=['password'])
        return Response({'message': 'Mot de passe modifié avec succès.'})


class StudentListView(generics.ListAPIView):
    """GET /api/auth/teacher/students/?status=pending|validated|all"""
    serializer_class = StudentAdminSerializer
    permission_classes = [IsTeacher]

    def get_queryset(self):
        queryset = User.objects.filter(role='ETUDIANT').select_related('level')

        status = self.request.query_params.get('status', 'all')
        if status == 'pending':
            queryset = queryset.filter(is_validated=False)
        elif status == 'validated':
            queryset = queryset.filter(is_validated=True)

        return queryset.order_by('-date_joined')


class StudentDetailView(generics.RetrieveUpdateDestroyAPIView):
    """PATCH : valider / modifier le profil ; DELETE : refuser / supprimer."""
    serializer_class = StudentAdminSerializer
    permission_classes = [IsTeacher]
    http_method_names = ['get', 'patch', 'delete', 'head', 'options']

    def get_queryset(self):
        return User.objects.filter(role='ETUDIANT').select_related('level')