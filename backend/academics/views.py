from django.http import FileResponse, Http404
from django.utils.text import slugify
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from .models import Level, Subject, Chapter
from .serializers import (
    LevelSerializer,
    SubjectSerializer,
    ChapterSerializer
)
from .permissions import IsTeacherOrReadOnly



class LevelViewSet(viewsets.ModelViewSet):
    serializer_class = LevelSerializer
    permission_classes = [IsTeacherOrReadOnly]

    def get_queryset(self):
        user = self.request.user

        # Visiteur non connecté : afficher tous les niveaux
        if not user.is_authenticated:
            return Level.objects.all()

        # Enseignante : afficher tous les niveaux
        if user.is_staff or user.role == 'ENSEIGNANTE':
            return Level.objects.all()

        # Étudiant : afficher uniquement son niveau
        if user.role == 'ETUDIANT' and user.level_id:
            return Level.objects.filter(id=user.level_id)

        return Level.objects.none()


class SubjectViewSet(viewsets.ModelViewSet):
    serializer_class = SubjectSerializer
    permission_classes = [IsTeacherOrReadOnly]

    def get_queryset(self):
        user = self.request.user
        queryset = Subject.objects.select_related('level').all()

        if user.role == 'ENSEIGNANTE':
            return queryset

        if user.role == 'ETUDIANT' and user.level:
            return queryset.filter(level=user.level)

        return queryset.none()



class ChapterViewSet(viewsets.ModelViewSet):
    serializer_class = ChapterSerializer
    permission_classes = [IsTeacherOrReadOnly]

    def get_queryset(self):
        user = self.request.user

        queryset = Chapter.objects.select_related(
            'subject',
            'subject__level'
        ).all()

        if user.role == 'ENSEIGNANTE':
            pass

        elif user.role == 'ETUDIANT' and user.level:
            queryset = queryset.filter(
                subject__level=user.level
            )

        else:
            return queryset.none()

        subject_id = self.request.query_params.get('subject')

        if subject_id:
            queryset = queryset.filter(subject_id=subject_id)

        return queryset

    @action(detail=True, methods=['get'], url_path='download',
            permission_classes=[IsAuthenticated])
    def download(self, request, pk=None):
        """GET /api/academics/chapters/<id>/download/
        Télécharge le PDF du chapitre. get_object() réutilise get_queryset() :
        un étudiant ne peut télécharger que les cours de SON niveau."""
        chapter = self.get_object()

        if not chapter.course_pdf:
            raise Http404("Aucun PDF pour ce chapitre.")

        try:
            pdf_file = chapter.course_pdf.open('rb')
        except FileNotFoundError:
            raise Http404("Fichier introuvable sur le serveur.")

        filename = f"{slugify(chapter.title) or 'cours'}.pdf"
        return FileResponse(
            pdf_file,
            as_attachment=True,
            filename=filename,
            content_type='application/pdf',
        )