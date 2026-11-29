from django.urls import path
from .question_views import add_question_view
from .views import generate_questions_view, get_test_questions,update_question_view ,validate_question_view ,delete_question_view, publish_test_view

urlpatterns = [
    path(
        'generate-questions/',
        generate_questions_view,
        name='generate_questions'
    ),
    path(
        'tests/<int:test_id>/questions/',
        get_test_questions,
        name='get_test_questions'
    ),
    path(
        'tests/<int:test_id>/questions/add/',
        add_question_view,
        name='add_question'
    ),
    path(
        'questions/<int:question_id>/',
        update_question_view,
        name='update_question'
    ),
    path(
        'questions/<int:question_id>/validate/',
        validate_question_view,
        name='validate_question'
    ),
    path(
        'questions/<int:question_id>/delete/',
        delete_question_view,
        name='delete_question'
    ),
    path(
        'tests/<int:test_id>/publish/',
        publish_test_view,
        name='publish_test'
    ),
]