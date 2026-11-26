from rest_framework import serializers
from .models import Level, Subject, Chapter


class LevelSerializer(serializers.ModelSerializer):

    class Meta:
        model = Level
        fields = '__all__'


class SubjectSerializer(serializers.ModelSerializer):
    level_name = serializers.CharField(
        source='level.name',
        read_only=True
    )

    class Meta:
        model = Subject
        fields = '__all__'


class ChapterSerializer(serializers.ModelSerializer):
    subject_name = serializers.CharField(
        source='subject.name',
        read_only=True
    )

    class Meta:
        model = Chapter
        fields = '__all__'