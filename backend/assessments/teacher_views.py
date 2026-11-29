from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework import status
from django.shortcuts import get_object_or_404

from academics.models import Chapter
from ai_services.permissions import IsTeacher
from .models import Test


def serialize_test(test):
    questions = test.questions.all()
    return {
        'id': test.id,
        'title': test.title,
        'chapter': test.chapter_id,
        'chapter_title': test.chapter.title,
        'subject': test.chapter.subject_id,
        'level': test.chapter.subject.level_id,
        'subject_name': test.chapter.subject.name,
        'duration': test.duration,
        'is_published': test.is_published,
        'created_at': test.created_at,
        'number_of_questions': len(questions),
        'number_validated': sum(1 for q in questions if q.is_validated),
    }


@api_view(['GET', 'POST'])
@permission_classes([IsTeacher])
def teacher_tests(request):
    """GET : tous les tests (publiés ou non). POST : créer un test vide."""
    if request.method == 'GET':
        tests = Test.objects.select_related(
            'chapter', 'chapter__subject'
        ).prefetch_related('questions').order_by('-created_at')
        return Response([serialize_test(t) for t in tests])

    title = (request.data.get('title') or '').strip()
    chapter = get_object_or_404(Chapter, id=request.data.get('chapter'))
    try:
        duration = int(request.data.get('duration', 30))
    except (TypeError, ValueError):
        duration = 0

    if not title or duration < 1:
        return Response(
            {'error': 'Titre et durée (en minutes) obligatoires.'},
            status=status.HTTP_400_BAD_REQUEST
        )

    test = Test.objects.create(title=title, chapter=chapter, duration=duration)
    return Response(serialize_test(test), status=status.HTTP_201_CREATED)


@api_view(['PATCH', 'DELETE'])
@permission_classes([IsTeacher])
def teacher_test_detail(request, test_id):
    """PATCH : titre / durée / dépublication. DELETE : supprimer le test."""
    test = get_object_or_404(Test, id=test_id)

    if request.method == 'DELETE':
        test.delete()
        return Response({'message': 'Test supprimé.'})

    if 'title' in request.data:
        title = (request.data['title'] or '').strip()
        if not title:
            return Response({'error': 'Titre invalide.'}, status=400)
        test.title = title

    if 'duration' in request.data:
        try:
            duration = int(request.data['duration'])
            if duration < 1:
                raise ValueError
        except (TypeError, ValueError):
            return Response({'error': 'Durée invalide.'}, status=400)
        test.duration = duration

    # Seule la dépublication est permise ici ; la publication passe par
    # /api/ai/tests/<id>/publish/ qui vérifie la validation des questions.
    if request.data.get('is_published') is False:
        test.is_published = False

    test.save()
    return Response(serialize_test(test))