from rest_framework import viewsets
from .models import Level, Subject, Chapter
from .serializers import (
    LevelSerializer,
    SubjectSerializer,
    ChapterSerializer
)
from .permissions import IsTeacherOrReadOnly


class LevelViewSet(viewsets.ModelViewSet):
    queryset = Level.objects.all()
    serializer_class = LevelSerializer
    permission_classes = [IsTeacherOrReadOnly]


class SubjectViewSet(viewsets.ModelViewSet):
    queryset = Subject.objects.select_related('level').all()
    serializer_class = SubjectSerializer
    permission_classes = [IsTeacherOrReadOnly]


class ChapterViewSet(viewsets.ModelViewSet):
    queryset = Chapter.objects.select_related('subject').all()
    serializer_class = ChapterSerializer
    permission_classes = [IsTeacherOrReadOnly]