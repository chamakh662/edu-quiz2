
from django.db import models
from academics.models import Chapter


class Test(models.Model):
    title = models.CharField(max_length=200)
    chapter = models.ForeignKey(
        Chapter,
        on_delete=models.CASCADE,
        related_name='tests'
    )
    duration = models.PositiveIntegerField(
        help_text="Durée du test en minutes"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class Question(models.Model):
    test = models.ForeignKey(
        Test,
        on_delete=models.CASCADE,
        related_name='questions'
    )
    text = models.TextField()

    def __str__(self):
        return self.text[:60]


class Option(models.Model):
    question = models.ForeignKey(
        Question,
        on_delete=models.CASCADE,
        related_name='options'
    )
    text = models.CharField(max_length=300)
    is_correct = models.BooleanField(default=False)

    def __str__(self):
        return self.text
