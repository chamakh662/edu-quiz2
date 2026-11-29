from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response

from assessments.models import Test, Question, Option
from .permissions import IsTeacher


@api_view(['POST'])
@permission_classes([IsTeacher])
def add_question_view(request, test_id):
    """Ajoute une question (avec ses 4 propositions) à un test, à la main.

    Corps : {text, type, explanation, options: [{text, is_correct} x4]}
    La question est créée « à valider », comme les questions générées.
    """
    test = get_object_or_404(Test, id=test_id)

    text = request.data.get('text')
    question_type = request.data.get('type', 'cours')
    explanation = request.data.get('explanation', '')
    options = request.data.get('options')

    if not isinstance(text, str) or not text.strip():
        return Response({"error": "Le texte de la question est obligatoire."}, status=400)

    if question_type not in ['cours', 'complementaire']:
        return Response({"error": "Type de question invalide."}, status=400)

    if not isinstance(explanation, str):
        return Response({"error": "Explication invalide."}, status=400)

    if not isinstance(options, list) or len(options) != 4:
        return Response(
            {"error": "La question doit contenir exactement 4 propositions."},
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
        if len(option['text'].strip()) > 300:
            return Response(
                {"error": "Une proposition ne peut pas dépasser 300 caractères."},
                status=400
            )

    if sum(1 for o in options if o['is_correct']) != 1:
        return Response({"error": "Une seule proposition doit être correcte."}, status=400)

    with transaction.atomic():
        question = Question.objects.create(
            test=test,
            text=text.strip(),
            question_type=question_type,
            explanation=explanation.strip(),
            is_validated=False
        )
        for option in options:
            Option.objects.create(
                question=question,
                text=option['text'].strip(),
                is_correct=option['is_correct']
            )

    return Response({
        "message": "Question ajoutée avec succès.",
        "question": {
            "id": question.id,
            "text": question.text,
            "type": question.question_type,
            "explanation": question.explanation,
            "is_validated": question.is_validated,
            "options": [
                {"id": o.id, "text": o.text, "is_correct": o.is_correct}
                for o in question.options.all()
            ]
        }
    }, status=201)