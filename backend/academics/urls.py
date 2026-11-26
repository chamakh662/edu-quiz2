from rest_framework.routers import DefaultRouter
from .views import LevelViewSet, SubjectViewSet, ChapterViewSet

router = DefaultRouter()

router.register('levels', LevelViewSet, basename='level')
router.register('subjects', SubjectViewSet, basename='subject')
router.register('chapters', ChapterViewSet, basename='chapter')

urlpatterns = router.urls