
from django.urls import path
from .views import get_published_tests, get_test_details
from .teacher_views import teacher_tests, teacher_test_detail
urlpatterns = [
    path(
        'published-tests/',
        get_published_tests,
        name='get_published_tests'
    ),
    path(
        'tests/<int:test_id>/',
        get_test_details,
        name='get_test_details'
    ),
    path('teacher/tests/', teacher_tests, name='teacher_tests'),
    path('teacher/tests/<int:test_id>/', teacher_test_detail, name='teacher_test_detail'),
]
