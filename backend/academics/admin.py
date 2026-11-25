
from django.contrib import admin
from .models import Level, Subject, Chapter


@admin.register(Level)
class LevelAdmin(admin.ModelAdmin):
    list_display = ('id', 'name')


@admin.register(Subject)
class SubjectAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'level')


@admin.register(Chapter)
class ChapterAdmin(admin.ModelAdmin):
    list_display = ('id', 'title', 'subject')
    fields = ('title', 'subject', 'course_pdf')
