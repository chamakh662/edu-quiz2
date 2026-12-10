import json
from django.conf import settings
from google import genai
from google.genai import types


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

    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=[pdf_part, prompt],
        config=types.GenerateContentConfig(
            response_mime_type="application/json",
            temperature=0.2
        )
    )

    return json.loads(response.text)