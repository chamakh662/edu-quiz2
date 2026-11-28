
from rest_framework import serializers
from .models import User
from academics.models import Level


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    first_name = serializers.CharField(required=True, max_length=150)
    last_name = serializers.CharField(required=True, max_length=150)

    level = serializers.PrimaryKeyRelatedField(
        queryset=Level.objects.all(),
        required=True
    )

    class Meta:
        model = User
        fields = [
            'id',
            'first_name',
            'last_name',
            'email',
            'password',
            'role',
            'level'
        ]

    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data['email'],
            password=validated_data['password'],
            first_name=validated_data['first_name'],
            last_name=validated_data['last_name'],
            role='ETUDIANT',
            level=validated_data['level']
        )
        return user


class UserSerializer(serializers.ModelSerializer):
    level_name = serializers.CharField(
        source='level.name',
        read_only=True,
        allow_null=True
    )

    # Le niveau est visible mais non modifiable
    level = serializers.PrimaryKeyRelatedField(
        read_only=True
    )

    class Meta:
        model = User
        fields = [
            'id',
            'first_name',
            'last_name',
            'email',
            'role',
            'level',
            'level_name'
        ]

        read_only_fields = [
            'id',
            'role',
            'level',
            'level_name'
        ]
