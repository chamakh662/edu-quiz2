from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    RegisterView,
    LoginView,
    MeView,
    ChangePasswordView,
    StudentListView,
    StudentDetailView,
    PasswordResetRequestView,
    PasswordResetConfirmView,
)


urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('me/', MeView.as_view(), name='me'),
    path('password-reset/', PasswordResetRequestView.as_view(), name='password_reset'),
    path('password-reset-confirm/', PasswordResetConfirmView.as_view(), name='password_reset_confirm'),
    path('change-password/', ChangePasswordView.as_view(), name='change_password'),

    # Espace enseignante
    path('teacher/students/', StudentListView.as_view(), name='teacher_students'),
    path('teacher/students/<int:pk>/', StudentDetailView.as_view(), name='teacher_student_detail'),
]