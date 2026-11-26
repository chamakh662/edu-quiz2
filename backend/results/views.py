from django.utils import timezone
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from assessments.models import Test
from .models import Attempt


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def start_test(request, test_id):

    # Vérifier que le test existe et est publié
    try:
        test = Test.objects.get(
            id=test_id,
            is_published=True
        )
    except Test.DoesNotExist:
        return Response(
            {"error": "Test introuvable ou non publié."},
            status=404
        )

    # Vérifier que l'utilisateur est un étudiant
    if request.user.role != 'ETUDIANT':
        return Response(
            {"error": "Seuls les étudiants peuvent commencer un test."},
            status=403
        )

    # Vérifier si l'étudiant a déjà commencé ce test
    if Attempt.objects.filter(
        student=request.user,
        test=test
    ).exists():
        return Response(
            {"error": "Vous avez déjà commencé ce test."},
            status=400
        )

    # Créer la tentative
    attempt = Attempt.objects.create(
        student=request.user,
        test=test
    )

    return Response({
        "message": "Test commencé avec succès.",
        "attempt_id": attempt.id,
        "test_id": test.id,
        "started_at": attempt.started_at,
        "duration": test.duration
    }, status=201)

from django.db import transaction
from datetime import timedelta
from rest_framework import status

from .models import Answer
from assessments.models import Question, Option


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_test(request, attempt_id):

    # Vérifier la tentative de l'étudiant connecté
    try:
        attempt = Attempt.objects.get(
            id=attempt_id,
            student=request.user
        )
    except Attempt.DoesNotExist:
        return Response(
            {"error": "Tentative introuvable."},
            status=404
        )

    # Vérifier le rôle
    if request.user.role != 'ETUDIANT':
        return Response(
            {"error": "Accès réservé aux étudiants."},
            status=403
        )

    # Vérifier si le test est déjà soumis
    if attempt.submitted_at:
        return Response(
            {"error": "Ce test a déjà été soumis."},
            status=400
        )

    # Vérifier le temps disponible
    deadline = attempt.started_at + timedelta(
        minutes=attempt.test.duration
    )

    if timezone.now() > deadline:
        return Response(
            {"error": "Le temps du test est écoulé."},
            status=400
        )

    # Récupérer les réponses envoyées
    answers = request.data.get('answers', [])

    if not isinstance(answers, list):
        return Response(
            {"error": "Le format des réponses est invalide."},
            status=400
        )

    questions = attempt.test.questions.filter(is_validated=True)
    question_ids = set(questions.values_list('id', flat=True))

    received_question_ids = set()
    validated_answers = []

    # Vérifier toutes les réponses avant de les enregistrer
    for answer in answers:
        question_id = answer.get('question_id')
        option_id = answer.get('option_id')

        if question_id in received_question_ids:
            return Response(
                {"error": "Une question ne peut avoir qu'une seule réponse."},
                status=400
            )

        received_question_ids.add(question_id)

        if question_id not in question_ids:
            return Response(
                {"error": "Question invalide pour ce test."},
                status=400
            )

        try:
            option = Option.objects.get(
                id=option_id,
                question_id=question_id
            )
        except Option.DoesNotExist:
            return Response(
                {"error": "Option invalide pour cette question."},
                status=400
            )

        validated_answers.append((question_id, option))

    # Enregistrer les réponses et calculer la note
    with transaction.atomic():
        correct_count = 0

        for question_id, option in validated_answers:
            Answer.objects.create(
                attempt=attempt,
                question_id=question_id,
                selected_option=option
            )

            if option.is_correct:
                correct_count += 1

        total_questions = questions.count()

        score = (
            (correct_count / total_questions) * 20
            if total_questions > 0 else 0
        )

        attempt.score = round(score, 2)
        attempt.submitted_at = timezone.now()
        attempt.save()

    return Response({
        "message": "Test soumis avec succès.",
        "attempt_id": attempt.id,
        "correct_answers": correct_count,
        "total_questions": total_questions,
        "score": attempt.score,
        "submitted_at": attempt.submitted_at
    }, status=200)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_test_result(request, attempt_id):

    # Vérifier le rôle de l'utilisateur
    if request.user.role != 'ETUDIANT':
        return Response(
            {"error": "Accès réservé aux étudiants."},
            status=403
        )

    # Récupérer la tentative de l'étudiant
    try:
        attempt = Attempt.objects.get(
            id=attempt_id,
            student=request.user
        )
    except Attempt.DoesNotExist:
        return Response(
            {"error": "Résultat introuvable."},
            status=404
        )

    # Vérifier que le test est soumis
    if not attempt.submitted_at:
        return Response(
            {"error": "Vous devez terminer le test avant de consulter la correction."},
            status=400
        )

    corrections = []

    answers = attempt.answers.select_related(
        'question',
        'selected_option'
    ).prefetch_related('question__options')

    for answer in answers:

        question = answer.question

        correct_option = question.options.filter(
            is_correct=True
        ).first()

        corrections.append({
            "question_id": question.id,
            "question": question.text,
            "selected_answer": (
                answer.selected_option.text
                if answer.selected_option else None
            ),
            "correct_answer": (
                correct_option.text
                if correct_option else None
            ),
            "is_correct": (
                answer.selected_option.is_correct
                if answer.selected_option else False
            ),
            "explanation": question.explanation
        })

    return Response({
        "test_title": attempt.test.title,
        "score": attempt.score,
        "submitted_at": attempt.submitted_at,
        "total_questions": attempt.test.questions.filter(
            is_validated=True
        ).count(),
        "corrections": corrections
    })

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_student_history(request):

    # Vérifier le rôle de l'utilisateur
    if request.user.role != 'ETUDIANT':
        return Response(
            {"error": "Accès réservé aux étudiants."},
            status=403
        )

    # Récupérer les tentatives terminées de cet étudiant
    attempts = Attempt.objects.filter(
        student=request.user,
        submitted_at__isnull=False
    ).select_related(
        'test',
        'test__chapter'
    ).order_by('-submitted_at')

    history = []

    for attempt in attempts:

        total_questions = attempt.test.questions.filter(
            is_validated=True
        ).count()

        correct_answers = attempt.answers.filter(
            selected_option__is_correct=True
        ).count()

        history.append({
            "attempt_id": attempt.id,
            "test_id": attempt.test.id,
            "test_title": attempt.test.title,
            "chapter": attempt.test.chapter.title,
            "score": float(attempt.score),
            "correct_answers": correct_answers,
            "total_questions": total_questions,
            "submitted_at": attempt.submitted_at
        })

    return Response({
        "student": request.user.email,
        "total_tests_completed": len(history),
        "history": history
    })