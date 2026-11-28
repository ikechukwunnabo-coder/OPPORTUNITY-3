import uuid

from django.contrib.auth import get_user_model
from rest_framework import serializers

User = get_user_model()


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'email', 'username', 'phone', 'email_verified')
        read_only_fields = ('id', 'email', 'email_verified')


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        min_length=8,
        trim_whitespace=False,
        style={'input_type': 'password'},
    )

    class Meta:
        model = User
        fields = ('email', 'username', 'phone', 'password')
        extra_kwargs = {
            'email': {'required': True},
            'username': {'required': True},
            'phone': {'required': False, 'allow_blank': True},
        }

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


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
