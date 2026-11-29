from rest_framework.decorators import api_view, permission_classes
from rest_framework import status
from rest_framework.response import Response

from ai_services.permissions import IsTeacher
from .models import Attempt


@api_view(['GET'])
@permission_classes([IsTeacher])
def teacher_results(request):
    """Tentatives terminées de tous les étudiants (?test=<id> pour filtrer)."""
    attempts = Attempt.objects.filter(
        submitted_at__isnull=False
    ).select_related(
        'student', 'student__level', 'test'
    ).order_by('-submitted_at')

    test_id = request.query_params.get('test')
    if test_id:
        attempts = attempts.filter(test_id=test_id)

    return Response([
        {
            'attempt_id': a.id,
            'student_name': f'{a.student.first_name} {a.student.last_name}'.strip()
                            or a.student.email,
            'student_email': a.student.email,
            'level': a.student.level.name if a.student.level else None,
            'test_id': a.test_id,
            'test_title': a.test.title,
            'score': float(a.score),
            'submitted_at': a.submitted_at,
        }
        for a in attempts
    ])


@api_view(['GET'])
@permission_classes([IsTeacher])
def teacher_attempt_detail(request, attempt_id):
    """Détail d'une tentative : chaque question, la réponse de l'étudiant et la bonne réponse."""
    try:
        attempt = Attempt.objects.select_related(
            'student', 'student__level', 'test'
        ).get(id=attempt_id, submitted_at__isnull=False)
    except Attempt.DoesNotExist:
        return Response(
            {'error': 'Tentative introuvable ou non terminée.'},
            status=status.HTTP_404_NOT_FOUND
        )

    answers = {
        a.question_id: a.selected_option_id
        for a in attempt.answers.all()
    }

    # Mêmes questions que celles comptées dans la note de l'étudiant
    questions = attempt.test.questions.filter(
        is_validated=True
    ).prefetch_related('options').order_by('id')

    items = []
    correct = unanswered = 0

    for q in questions:
        selected_id = answers.get(q.id)
        options = list(q.options.all())
        selected = next((o for o in options if o.id == selected_id), None)

        is_correct = bool(selected and selected.is_correct)
        correct += is_correct
        unanswered += selected is None

        items.append({
            'question_id': q.id,
            'text': q.text,
            'type': q.question_type,
            'explanation': q.explanation,
            'is_correct': is_correct,
            'answered': selected is not None,
            'options': [
                {
                    'id': o.id,
                    'text': o.text,
                    'is_correct': o.is_correct,
                    'selected': o.id == selected_id,
                }
                for o in options
            ],
        })

    student = attempt.student
    return Response({
        'attempt_id': attempt.id,
        'student_name': f'{student.first_name} {student.last_name}'.strip() or student.email,
        'student_email': student.email,
        'level': student.level.name if student.level else None,
        'test_id': attempt.test_id,
        'test_title': attempt.test.title,
        'score': float(attempt.score),
        'started_at': attempt.started_at,
        'submitted_at': attempt.submitted_at,
        'total_questions': len(items),
        'correct_answers': correct,
        'wrong_answers': len(items) - correct - unanswered,
        'unanswered': unanswered,
        'questions': items,
    })