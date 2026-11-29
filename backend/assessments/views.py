from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Test


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_published_tests(request):

    # Récupérer uniquement les tests publiés
    tests = Test.objects.filter(is_published=True).select_related(
        'chapter'
    )

    # Un étudiant ne voit que les tests de son niveau
    if request.user.role == 'ETUDIANT':
        tests = tests.filter(chapter__subject__level_id=request.user.level_id)

    data = []

    for test in tests:
        data.append({
            'id': test.id,
            'title': test.title,
            'chapter': test.chapter.title,
            'duration': test.duration,
            'number_of_questions': test.questions.count()
        })

    return Response(data)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_test_details(request, test_id):

    filters = {'id': test_id, 'is_published': True}

    # Un étudiant ne peut ouvrir que les tests de son niveau
    if request.user.role == 'ETUDIANT':
        filters['chapter__subject__level_id'] = request.user.level_id

    try:
        test = Test.objects.get(**filters)
    except Test.DoesNotExist:
        return Response(
            {"error": "Test introuvable ou non publié."},
            status=404
        )

    questions = test.questions.filter(
        is_validated=True
    )

    data = []

    for question in questions:
        options = []

        for option in question.options.all():
            options.append({
                'id': option.id,
                'text': option.text
            })

        data.append({
            'id': question.id,
            'text': question.text,
            'question_type': question.question_type,
            'options': options
        })

    return Response({
        'test_id': test.id,
        'title': test.title,
        'duration': test.duration,
        'questions': data
    })