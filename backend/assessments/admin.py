from django.contrib import admin
from .models import Test, Question, Option


class OptionInline(admin.TabularInline):
    model = Option
    extra = 4


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = (
        'text',
        'test',
        'question_type',
        'is_validated',
    )

    list_filter = (
        'question_type',
        'is_validated',
    )

    search_fields = ('text',)

    list_editable = ('is_validated',)

    inlines = [OptionInline]


@admin.register(Test)
class TestAdmin(admin.ModelAdmin):
    list_display = ('title', 'chapter', 'duration')