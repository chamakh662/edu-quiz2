import logging

from rest_framework.decorators import api_view, permission_classes
from django.db import transaction
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from rest_framework import status

from academics.models import Chapter
from assessments.models import Test, Question, Option
from .services import generate_questions_from_pdf, AIServiceBusy
from .permissions import IsTeacher

logger = logging.getLogger(__name__)


@api_view(['GET'])
@permission_classes([IsTeacher])
def get_test_questions(request, test_id):

    test = get_object_or_404(Test, id=test_id)

    questions = test.questions.all()

    data = []

    for question in questions:
        data.append({
            "id": question.id,
            "text": question.text,
            "type": question.question_type,
            "explanation": question.explanation,
            "is_validated": question.is_validated,
            "options": [
                {
                    "id": option.id,
                    "text": option.text,
                    "is_correct": option.is_correct
                }
                for option in question.options.all()
            ]
        })

    return Response({
        "test_id": test.id,
        "test_title": test.title,
        "questions": data
    }, status=status.HTTP_200_OK)


@api_view(['POST'])
@permission_classes([IsTeacher])
def generate_questions_view(request):

    # 1. Vérifier le chapitre
    chapter_id = request.data.get('chapter_id')

    if not chapter_id:
        return Response(
            {"error": "L'identifiant du chapitre est obligatoire."},
            status=400
        )

    try:
        chapter = Chapter.objects.get(id=chapter_id)
    except Chapter.DoesNotExist:
        return Response(
            {"error": "Chapitre introuvable."},
            status=404
        )

    # 2. Vérifier le PDF
    if not chapter.course_pdf:
        return Response(
            {"error": "Aucun PDF n'est associé à ce chapitre."},
            status=400
        )

    # 3. Récupérer le nombre de questions
    number_of_questions = request.data.get('number_of_questions', 10)

    try:
        number_of_questions = int(number_of_questions)
    except (TypeError, ValueError):
        return Response(
            {"error": "Le nombre de questions doit être un entier."},
            status=400
        )

    if not 1 <= number_of_questions <= 50:
        return Response(
            {"error": "Le nombre doit être compris entre 1 et 50."},
            status=400
        )

    # 4. Durée du test en minutes (30 par défaut)
    try:
        duration = int(request.data.get('duration', 30))
    except (TypeError, ValueError):
        return Response(
            {"error": "La durée doit être un nombre entier de minutes."},
            status=400
        )

    if not 1 <= duration <= 600:
        return Response(
            {"error": "La durée doit être comprise entre 1 et 600 minutes."},
            status=400
        )

    # 5. Générer et enregistrer les questions
    try:
        result = generate_questions_from_pdf(
            chapter.course_pdf,
            number_of_questions
        )

        # Créer un test pour ce chapitre
        test = Test.objects.create(
            title=f"Questions générées - {chapter.title}",
            chapter=chapter,
            duration=duration
        )

        saved_questions = []

        for item in result.get('questions', []):

            options = item.get('options', [])
            correct_answer = item.get('correct_answer')

            if (
                not isinstance(options, list)
                or len(options) != 4
                or not isinstance(correct_answer, int)
                or isinstance(correct_answer, bool)
                or not 0 <= correct_answer < 4
            ):
                continue

            question = Question.objects.create(
                test=test,
                text=item['text'],
                question_type=item.get('type', 'cours'),
                explanation=item.get('explanation', ''),
                is_validated=False
            )

            for index, option_text in enumerate(options):
                Option.objects.create(
                    question=question,
                    text=option_text,
                    is_correct=(index == correct_answer)
                )

            saved_questions.append({
                "id": question.id,
                "text": question.text,
                "type": question.question_type,
                "explanation": question.explanation,
                "is_validated": question.is_validated,
                "options": [
                    {
                        "id": option.id,
                        "text": option.text,
                        "is_correct": option.is_correct
                    }
                    for option in question.options.all()
                ]
            })

        return Response({
            "message": "Questions générées et enregistrées avec succès.",
            "test_id": test.id,
            "total_questions": len(saved_questions),
            "questions": saved_questions
        }, status=201)

    except AIServiceBusy:
        return Response(
            {"error": "Le service IA est occupé. Réessayez dans quelques minutes."},
            status=503
        )

    except Exception:
        logger.exception("Erreur generate_questions")
        return Response(
            {"error": "Une erreur est survenue pendant la génération ou l'enregistrement."},
            status=500
        )


@api_view(['PATCH'])
@permission_classes([IsTeacher])
def update_question_view(request, question_id):

    question = get_object_or_404(Question, id=question_id)

    text = request.data.get('text')
    question_type = request.data.get('type')
    explanation = request.data.get('explanation', '')
    options = request.data.get('options')

    # Vérifier le texte
    if not isinstance(text, str) or not text.strip():
        return Response(
            {"error": "Le texte de la question est obligatoire."},
            status=400
        )

    # Vérifier le type
    if question_type not in ['cours', 'complementaire']:
        return Response(
            {"error": "Type de question invalide."},
            status=400
        )

    # Vérifier les propositions
    if not isinstance(options, list) or len(options) != 4:
        return Response(
            {"error": "La question doit contenir exactement 4 propositions."},
            status=400
        )

    correct_count = sum(
        1 for option in options
        if isinstance(option, dict) and option.get('is_correct') is True
    )

    if correct_count != 1:
        return Response(
            {"error": "Une seule proposition doit être correcte."},
            status=400
        )

    for option in options:
        if (
            not isinstance(option, dict)
            or not isinstance(option.get('text'), str)
            or not option['text'].strip()
            or not isinstance(option.get('is_correct'), bool)
        ):
            return Response(
                {"error": "Chaque proposition doit avoir un texte et un statut correct/incorrect."},
                status=400
            )

    # Modifier la question et ses propositions
    with transaction.atomic():

        question.text = text.strip()
        question.question_type = question_type
        question.explanation = explanation
        question.is_validated = False
        question.save()

        question.options.all().delete()

        for option in options:
            Option.objects.create(
                question=question,
                text=option['text'].strip(),
                is_correct=option['is_correct']
            )

    return Response({
        "message": "Question modifiée avec succès.",
        "question": {
            "id": question.id,
            "text": question.text,
            "type": question.question_type,
            "explanation": question.explanation,
            "is_validated": question.is_validated,
            "options": [
                {
                    "id": option.id,
                    "text": option.text,
                    "is_correct": option.is_correct
                }
                for option in question.options.all()
            ]
        }
    }, status=200)


@api_view(['PATCH'])
@permission_classes([IsTeacher])
def validate_question_view(request, question_id):

    question = get_object_or_404(Question, id=question_id)

    question.is_validated = True
    question.save()

    return Response({
        "message": "Question validée avec succès.",
        "question": {
            "id": question.id,
            "text": question.text,
            "is_validated": question.is_validated
        }
    }, status=status.HTTP_200_OK)


@api_view(['DELETE'])
@permission_classes([IsTeacher])
def delete_question_view(request, question_id):

    question = get_object_or_404(Question, id=question_id)

    question.delete()

    return Response({
        "message": "Question supprimée avec succès."
    }, status=status.HTTP_200_OK)


@api_view(['PATCH'])
@permission_classes([IsTeacher])
def publish_test_view(request, test_id):
    test = get_object_or_404(Test, id=test_id)

    questions = test.questions.all()

    if not questions.exists():
        return Response({
            "error": "Impossible de publier un test sans questions."
        }, status=status.HTTP_400_BAD_REQUEST)

    if questions.filter(is_validated=False).exists():
        return Response({
            "error": "Toutes les questions doivent être validées avant la publication."
        }, status=status.HTTP_400_BAD_REQUEST)

    test.is_published = True
    test.save()

    return Response({
        "message": "Test publié avec succès.",
        "test_id": test.id,
        "is_published": test.is_published
    }, status=status.HTTP_200_OK)