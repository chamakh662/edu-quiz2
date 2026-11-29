from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    RegisterView,
    LoginView,
    MeView,
    ChangePasswordView,
    StudentListView,
    StudentDetailView,
)


urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('me/', MeView.as_view(), name='me'),
    path('change-password/', ChangePasswordView.as_view(), name='change_password'),

    # Espace enseignante
    path('teacher/students/', StudentListView.as_view(), name='teacher_students'),
    path('teacher/students/<int:pk>/', StudentDetailView.as_view(), name='teacher_student_detail'),
]