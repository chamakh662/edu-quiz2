import json
import time

from django.conf import settings
from google import genai
from google.genai import errors, types

# Models à essayer dans l'ordre : si le premier est surchargé, on passe au suivant
MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.5-flash",
]

RETRY_DELAYS = [2, 5]  # secondes entre les tentatives pour un même model


class AIServiceBusy(Exception):
    """Gemini est surchargé / indisponible après plusieurs tentatives."""


def generate_questions_from_pdf(pdf_file, number_of_questions=10):
    if not 1 <= number_of_questions <= 50:
        raise ValueError(
            "Le nombre de questions doit être entre 1 et 50."
        )

    if not settings.GEMINI_API_KEY:
        raise ValueError("La clé API Gemini est introuvable.")

    client = genai.Client(
        api_key=settings.GEMINI_API_KEY
    )

    # Lire le PDF depuis le storage (local ou Cloudinary)
    pdf_file.open('rb')
    try:
        pdf_bytes = pdf_file.read()
    finally:
        pdf_file.close()

    pdf_part = types.Part.from_bytes(
        data=pdf_bytes,
        mime_type='application/pdf'
    )

    prompt = f"""
    Analyse le PDF fourni et génère {number_of_questions} questions QCM.

    Les questions doivent être en français.

    Mélange deux types de questions :
    1. Questions basées sur le contenu du cours.
    2. Questions complémentaires basées sur des connaissances générales
       liées au sujet du cours.

    Pour chaque question, donne :
    - text : le texte de la question
    - type : "cours" ou "complementaire"
    - options : exactement 4 propositions
    - correct_answer : l'indice de la bonne réponse (0, 1, 2 ou 3)
    - explanation : une courte explication de la réponse.

    Retourne uniquement un JSON valide sous cette forme :

    {{
        "questions": [
            {{
                "text": "Question ?",
                "type": "cours",
                "options": [
                    "Réponse A",
                    "Réponse B",
                    "Réponse C",
                    "Réponse D"
                ],
                "correct_answer": 0,
                "explanation": "Explication."
            }}
        ]
    }}
    """

    config = types.GenerateContentConfig(
        response_mime_type="application/json",
        temperature=0.2
    )

    last_error = None

    for model in MODELS:
        for attempt in range(len(RETRY_DELAYS) + 1):
            try:
                response = client.models.generate_content(
                    model=model,
                    contents=[pdf_part, prompt],
                    config=config,
                )
                return json.loads(response.text)
            except errors.ServerError as e:
                # 5xx (503 UNAVAILABLE, etc.) : on réessaie, puis on change de model
                last_error = e
                if attempt < len(RETRY_DELAYS):
                    time.sleep(RETRY_DELAYS[attempt])
            except errors.ClientError as e:
                # 429 (quota) : on passe au model suivant ; autres 4xx : vraie erreur
                if getattr(e, "code", None) == 429:
                    last_error = e
                    break
                raise

    raise AIServiceBusy(
        "Le service IA est occupé. Réessayez dans quelques minutes."
    ) from last_error