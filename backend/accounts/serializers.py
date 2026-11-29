from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework.exceptions import AuthenticationFailed
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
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
            'level_name',
            'is_validated'
        ]

        read_only_fields = [
            'id',
            'role',
            'level',
            'level_name',
            'is_validated'
        ]


class LoginSerializer(TokenObtainPairSerializer):
    """Connexion JWT : refuse les étudiants non encore validés."""

    def validate(self, attrs):
        data = super().validate(attrs)  # identifiants incorrects => erreur standard

        user = self.user
        if user.role == 'ETUDIANT' and not user.is_staff and not user.is_validated:
            raise AuthenticationFailed(
                "Votre compte est en attente de validation par l'enseignante.",
                code='pending_validation'
            )
        return data


class StudentAdminSerializer(serializers.ModelSerializer):
    """Vue enseignante d'un étudiant : consultation, validation et modification."""

    level_name = serializers.CharField(
        source='level.name',
        read_only=True,
        allow_null=True
    )
    password = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True,
        min_length=8
    )

    class Meta:
        model = User
        fields = [
            'id',
            'first_name',
            'last_name',
            'email',
            'level',
            'level_name',
            'is_validated',
            'is_active',
            'date_joined',
            'password',
        ]
        read_only_fields = ['id', 'date_joined']

    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)
        instance = super().update(instance, validated_data)
        if password:
            instance.set_password(password)
            instance.save(update_fields=['password'])
        return instance


class ChangePasswordSerializer(serializers.Serializer):
    old_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate_old_password(self, value):
        if not self.context['request'].user.check_password(value):
            raise serializers.ValidationError("Mot de passe actuel incorrect.")
        return value

    def validate_new_password(self, value):
        validate_password(value, self.context['request'].user)
        return value