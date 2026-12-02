import logging

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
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
    PasswordResetRequestSerializer,
    PasswordResetConfirmSerializer,
)

logger = logging.getLogger(__name__)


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


class PasswordResetRequestView(generics.GenericAPIView):
    """POST /api/auth/password-reset/ {email}
    Envoie un lien de réinitialisation. Même réponse que l'e-mail existe ou non
    (pour ne pas révéler quels comptes existent)."""
    serializer_class = PasswordResetRequestSerializer
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            link = f"{settings.FRONTEND_URL}/reset-password/{uid}/{token}"
            if settings.DEBUG:
                # Dev : afficher le lien entier sur une seule ligne (facile à copier)
                print("\n>>> LIEN DE RESET :", link, "\n")
            try:
                send_mail(
                    subject="EduQuiz - Réinitialisation de votre mot de passe",
                    message=(
                        f"Bonjour {user.first_name},\n\n"
                        "Vous avez demandé la réinitialisation de votre mot de passe.\n"
                        f"Cliquez sur ce lien (valable 1 heure) :\n{link}\n\n"
                        "Si vous n'êtes pas à l'origine de cette demande, ignorez ce message."
                    ),
                    from_email=settings.DEFAULT_FROM_EMAIL,
                    recipient_list=[user.email],
                    fail_silently=False,
                )
            except Exception:
                logger.exception("Échec d'envoi de l'e-mail de réinitialisation")

        return Response({
            'message': "Si cette adresse existe, un e-mail de réinitialisation vient d'être envoyé."
        })


class PasswordResetConfirmView(generics.GenericAPIView):
    """POST /api/auth/password-reset-confirm/ {uid, token, new_password}"""
    serializer_class = PasswordResetConfirmSerializer
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        user.set_password(serializer.validated_data['new_password'])
        user.save(update_fields=['password'])
        return Response({'message': 'Mot de passe réinitialisé avec succès.'})