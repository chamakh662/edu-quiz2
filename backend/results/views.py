from datetime import timedelta

from django.db import transaction
from django.utils import timezone

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from assessments.models import Test, Question, Option
from .models import Attempt, Answer


# =====================================================
# 1. COMMENCER OU REPRENDRE UN TEST
# =====================================================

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
            status=status.HTTP_404_NOT_FOUND
        )

    # Vérifier le rôle de l'utilisateur
    if request.user.role != 'ETUDIANT':
        return Response(
            {"error": "Seuls les étudiants peuvent commencer un test."},
            status=status.HTTP_403_FORBIDDEN
        )

    # Vérifier que le test appartient au niveau de l'étudiant
    if test.chapter.subject.level_id != request.user.level_id:
        return Response(
            {"error": "Ce test n'est pas disponible pour votre niveau."},
            status=status.HTTP_404_NOT_FOUND
        )

    # Vérifier si une tentative existe déjà
    attempt = Attempt.objects.filter(
        student=request.user,
        test=test
    ).first()

    if attempt:

        # Le test est déjà terminé
        if attempt.submitted_at:
            return Response(
                {"error": "Vous avez déjà terminé ce test."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Vérifier si le temps est écoulé
        deadline = attempt.started_at + timedelta(
            minutes=test.duration
        )

        if timezone.now() > deadline + timedelta(seconds=10):
            return Response(
                {"error": "Le temps de ce test est écoulé."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Reprendre la tentative existante
        return Response({
            "message": "Reprise du test.",
            "attempt_id": attempt.id,
            "test_id": test.id,
            "started_at": attempt.started_at,
            "duration": test.duration
        }, status=status.HTTP_200_OK)

    # Créer une nouvelle tentative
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
    }, status=status.HTTP_201_CREATED)


# =====================================================
# 2. SOUMETTRE UN TEST
# =====================================================

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def submit_test(request, attempt_id):

    # Vérifier le rôle
    if request.user.role != 'ETUDIANT':
        return Response(
            {"error": "Accès réservé aux étudiants."},
            status=status.HTTP_403_FORBIDDEN
        )

    # Récupérer la tentative de l'étudiant connecté
    try:
        attempt = Attempt.objects.get(
            id=attempt_id,
            student=request.user
        )
    except Attempt.DoesNotExist:
        return Response(
            {"error": "Tentative introuvable."},
            status=status.HTTP_404_NOT_FOUND
        )

    # Vérifier si le test est déjà soumis
    if attempt.submitted_at:
        return Response(
            {"error": "Ce test a déjà été soumis."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Vérifier le temps disponible
    deadline = attempt.started_at + timedelta(
        minutes=attempt.test.duration
    )

    if timezone.now() > deadline + timedelta(seconds=10):
        return Response(
            {"error": "Le temps du test est écoulé."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Récupérer les réponses envoyées
    answers = request.data.get('answers', [])

    if not isinstance(answers, list):
        return Response(
            {"error": "Le format des réponses est invalide."},
            status=status.HTTP_400_BAD_REQUEST
        )

    # Récupérer les questions validées du test
    questions = attempt.test.questions.filter(
        is_validated=True
    )

    question_ids = set(
        questions.values_list('id', flat=True)
    )

    received_question_ids = set()
    validated_answers = []

    # Vérifier toutes les réponses avant de les enregistrer
    for answer in answers:

        if not isinstance(answer, dict):
            return Response(
                {"error": "Format d'une réponse invalide."},
                status=status.HTTP_400_BAD_REQUEST
            )

        question_id = answer.get('question_id')
        option_id = answer.get('option_id')

        try:
            question_id = int(question_id)
            option_id = int(option_id)
        except (TypeError, ValueError):
            return Response(
                {"error": "Identifiants de réponse invalides."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if question_id in received_question_ids:
            return Response(
                {"error": "Une question ne peut avoir qu'une seule réponse."},
                status=status.HTTP_400_BAD_REQUEST
            )

        received_question_ids.add(question_id)

        if question_id not in question_ids:
            return Response(
                {"error": "Question invalide pour ce test."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            option = Option.objects.get(
                id=option_id,
                question_id=question_id
            )
        except Option.DoesNotExist:
            return Response(
                {"error": "Option invalide pour cette question."},
                status=status.HTTP_400_BAD_REQUEST
            )

        validated_answers.append((question_id, option))

    # Enregistrer les réponses et calculer la note
    with transaction.atomic():

        # Verrouiller la tentative pour éviter les doubles soumissions simultanées
        locked_attempt = Attempt.objects.select_for_update().get(
            id=attempt_id,
            student=request.user
        )

        if locked_attempt.submitted_at:
            return Response(
                {"error": "Ce test a déjà été soumis."},
                status=status.HTTP_400_BAD_REQUEST
            )

        correct_count = 0

        for question_id, option in validated_answers:

            Answer.objects.update_or_create(
                attempt=locked_attempt,
                question_id=question_id,
                defaults={
                    'selected_option': option
                }
            )

            if option.is_correct:
                correct_count += 1

        total_questions = questions.count()

        score = (
            (correct_count / total_questions) * 20
            if total_questions > 0 else 0
        )

        locked_attempt.score = round(score, 2)
        locked_attempt.submitted_at = timezone.now()
        locked_attempt.save(
            update_fields=['score', 'submitted_at']
        )

    return Response({
        "message": "Test soumis avec succès.",
        "attempt_id": locked_attempt.id,
        "correct_answers": correct_count,
        "total_questions": total_questions,
        "score": locked_attempt.score,
        "submitted_at": locked_attempt.submitted_at
    }, status=status.HTTP_200_OK)


# =====================================================
# 3. AFFICHER LE RÉSULTAT ET LA CORRECTION
# =====================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_test_result(request, attempt_id):

    # Vérifier le rôle
    if request.user.role != 'ETUDIANT':
        return Response(
            {"error": "Accès réservé aux étudiants."},
            status=status.HTTP_403_FORBIDDEN
        )

    # Récupérer la tentative
    try:
        attempt = Attempt.objects.get(
            id=attempt_id,
            student=request.user
        )
    except Attempt.DoesNotExist:
        return Response(
            {"error": "Résultat introuvable."},
            status=status.HTTP_404_NOT_FOUND
        )

    # Vérifier que le test est terminé
    if not attempt.submitted_at:
        return Response(
            {"error": "Vous devez terminer le test avant de consulter la correction."},
            status=status.HTTP_400_BAD_REQUEST
        )

    corrections = []

    # Récupérer toutes les questions validées
    questions = attempt.test.questions.filter(
        is_validated=True
    ).prefetch_related('options')

    # Récupérer les réponses de l'étudiant
    answers = {
        answer.question_id: answer
        for answer in attempt.answers.select_related(
            'selected_option'
        )
    }

    correct_count = 0

    for question in questions:

        answer = answers.get(question.id)

        selected_option = (
            answer.selected_option
            if answer else None
        )

        correct_option = question.options.filter(
            is_correct=True
        ).first()

        is_correct = (
            selected_option.is_correct
            if selected_option else False
        )

        if is_correct:
            correct_count += 1

        corrections.append({
            "question_id": question.id,
            "question": question.text,

            "selected_answer": (
                selected_option.text
                if selected_option else None
            ),

            "correct_answer": (
                correct_option.text
                if correct_option else None
            ),

            "is_correct": is_correct,

            "explanation": question.explanation
        })

    return Response({
        "test_title": attempt.test.title,
        "score": attempt.score,
        "submitted_at": attempt.submitted_at,
        "total_questions": len(corrections),
        "correct_answers": correct_count,
        "corrections": corrections
    }, status=status.HTTP_200_OK)


# =====================================================
# 4. HISTORIQUE DES TESTS DE L'ÉTUDIANT
# =====================================================

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_student_history(request):

    # Vérifier le rôle
    if request.user.role != 'ETUDIANT':
        return Response(
            {"error": "Accès réservé aux étudiants."},
            status=status.HTTP_403_FORBIDDEN
        )

    # Récupérer les tentatives terminées
    attempts = Attempt.objects.filter(
        student=request.user,
        submitted_at__isnull=False
    ).select_related(
        'test',
        'test__chapter'
    ).prefetch_related(
        'answers__selected_option'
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
            "started_at": attempt.started_at,
            "submitted_at": attempt.submitted_at
        })

    return Response({
        "student": request.user.email,
        "total_tests_completed": len(history),
        "history": history
    }, status=status.HTTP_200_OK)