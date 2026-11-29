import uuid

from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.utils import timezone
from rest_framework import serializers

User = get_user_model()


def validate_password_strength(value, user=None):
    try:
        validate_password(value, user=user)
    except DjangoValidationError as exc:
        raise serializers.ValidationError(list(exc.messages)) from exc
    return value


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = (
            'id',
            'email',
            'username',
            'phone',
            'email_verified',
            'terms_accepted',
            'privacy_accepted',
            'terms_accepted_at',
            'privacy_accepted_at',
        )
        read_only_fields = (
            'id',
            'email',
            'email_verified',
            'terms_accepted',
            'privacy_accepted',
            'terms_accepted_at',
            'privacy_accepted_at',
        )


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        min_length=8,
        trim_whitespace=False,
        style={'input_type': 'password'},
    )
    accept_terms = serializers.BooleanField(write_only=True, required=True)
    accept_privacy = serializers.BooleanField(write_only=True, required=True)

    class Meta:
        model = User
        fields = ('email', 'username', 'phone', 'password', 'accept_terms', 'accept_privacy')
        extra_kwargs = {
            'email': {'required': True},
            'username': {'required': True},
            'phone': {'required': False, 'allow_blank': True},
        }

    def validate(self, attrs):
        if not attrs.get('accept_terms'):
            raise serializers.ValidationError(
                {'accept_terms': 'You must accept the Terms of Service.'}
            )
        if not attrs.get('accept_privacy'):
            raise serializers.ValidationError(
                {'accept_privacy': 'You must accept the Privacy Policy.'}
            )
        candidate = User(
            email=attrs.get('email', ''),
            username=attrs.get('username', ''),
        )
        validate_password_strength(attrs['password'], user=candidate)
        return attrs

    def create(self, validated_data):
        validated_data.pop('accept_terms')
        validated_data.pop('accept_privacy')
        accepted_at = timezone.now()
        return User.objects.create_user(
            **validated_data,
            terms_accepted=True,
            privacy_accepted=True,
            terms_accepted_at=accepted_at,
            privacy_accepted_at=accepted_at,
        )


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, trim_whitespace=False)

    def validate_email(self, value):
        return value.strip().lower()


class PasswordResetRequestSerializer(serializers.Serializer):
    email = serializers.EmailField()

    def validate_email(self, value):
        return value.strip().lower()


class PasswordResetConfirmSerializer(serializers.Serializer):
    token = serializers.UUIDField()
    new_password = serializers.CharField(
        write_only=True,
        min_length=8,
        trim_whitespace=False,
        style={'input_type': 'password'},
    )

    def validate_new_password(self, value):
        return validate_password_strength(value, user=self.context.get('user'))


class VerifyEmailSerializer(serializers.Serializer):
    token = serializers.UUIDField()


class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('email', 'username', 'phone')
        extra_kwargs = {
            'email': {'required': False},
            'username': {'required': False},
            'phone': {'required': False, 'allow_blank': True},
        }

    def validate_email(self, value):
        return value.strip().lower()

    def update(self, instance, validated_data):
        if 'email' in validated_data and validated_data['email'] != instance.email:
            instance.email_verified = False
            instance.email_verification_token = uuid.uuid4()
        for field, value in validated_data.items():
            setattr(instance, field, value)
        instance.save()
        return instance
