from django.contrib.auth.password_validation import validate_password
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_str
from django.utils.http import urlsafe_base64_decode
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

    role = serializers.ChoiceField(
        choices=['ETUDIANT', 'ENSEIGNANTE'],
        required=True,
        write_only=True
    )

    # Niveau choisi sur la page d'accueil (obligatoire pour un étudiant)
    level = serializers.PrimaryKeyRelatedField(
        queryset=Level.objects.all(),
        required=False,
        allow_null=True,
        write_only=True
    )

    def validate(self, attrs):
        selected_role = attrs.pop('role')
        selected_level = attrs.pop('level', None)

        # Vérification email et mot de passe
        data = super().validate(attrs)

        user = self.user

        # Vérification du rôle
        if user.role != selected_role:
            raise AuthenticationFailed(
                "Le rôle sélectionné ne correspond pas à votre compte.",
                code='wrong_role'
            )

        # Vérification du niveau (étudiant uniquement)
        if user.role == 'ETUDIANT':
            if selected_level is None:
                raise AuthenticationFailed(
                    "Veuillez sélectionner votre niveau.",
                    code='level_required'
                )
            if user.level_id != selected_level.id:
                raise AuthenticationFailed(
                    "Le niveau sélectionné ne correspond pas à votre niveau d'inscription.",
                    code='wrong_level'
                )

        # Vérification étudiant
        if user.role == 'ETUDIANT' and not user.is_staff:
            if not user.is_validated:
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


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(write_only=True, min_length=8)

    def validate(self, attrs):
        try:
            user_id = force_str(urlsafe_base64_decode(attrs['uid']))
            user = User.objects.get(pk=user_id)
        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            raise serializers.ValidationError(
                {'detail': "Lien invalide ou expiré. Refaites une demande."}
            )

        if not default_token_generator.check_token(user, attrs['token']):
            raise serializers.ValidationError(
                {'detail': "Lien invalide ou expiré. Refaites une demande."}
            )

        # Règles de mot de passe de Django (longueur, trop commun, etc.)
        validate_password(attrs['new_password'], user)

        attrs['user'] = user
        return attrs