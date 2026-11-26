
from django.urls import path
from .views import get_published_tests, get_test_details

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
]
