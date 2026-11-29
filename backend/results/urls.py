from django.urls import path
from .views import start_test, submit_test, get_test_result, get_student_history
from .teacher_views import teacher_results, teacher_attempt_detail
urlpatterns = [
    path(
        'tests/<int:test_id>/start/',
        start_test,
        name='start_test'
    ),
    path(
        'attempts/<int:attempt_id>/submit/',
        submit_test,
        name='submit_test'
    ),
    path(
        'attempts/<int:attempt_id>/result/',
        get_test_result,
        name='get_test_result'
    ),
    path(
        'history/',
        get_student_history,
        name='get_student_history'
    ),
    path('teacher/results/', teacher_results, name='teacher_results'),
    path('teacher/attempts/<int:attempt_id>/', teacher_attempt_detail, name='teacher_attempt_detail'),
]