
from django.db import models

from django.core.exceptions import ValidationError


def validate_pdf_file(file):
    # Vérifier l'extension
    if not file.name.lower().endswith('.pdf'):
        raise ValidationError("Veuillez sélectionner un fichier PDF.")

    # Limiter la taille à 20 Mo
    if file.size > 50 * 1024 * 1024:
        raise ValidationError("Le fichier ne doit pas dépasser 50 Mo.")

    # Vérifier que le contenu est réellement un PDF
    position = file.tell()
    file.seek(0)
    header = file.read(5)
    file.seek(position)

    if header != b'%PDF-':
        raise ValidationError("Le fichier sélectionné n'est pas un PDF valide.")

class Level(models.Model):
    name = models.CharField(max_length=100, unique=True)

    def __str__(self):
        return self.name


class Subject(models.Model):
    name = models.CharField(max_length=100)
    level = models.ForeignKey(
        Level,
        on_delete=models.CASCADE,
        related_name='subjects'
    )

    def __str__(self):
        return f"{self.name} - {self.level.name}"


class Chapter(models.Model):
    title = models.CharField(max_length=200)
    subject = models.ForeignKey(
        Subject,
        on_delete=models.CASCADE,
        related_name='chapters'
    )
    course_pdf = models.FileField(
        upload_to='courses/',
        validators=[validate_pdf_file],
        null=True,
        blank=True
    )

    def __str__(self):
        return f"{self.title} - {self.subject.name}"
