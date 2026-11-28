import uuid
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import authenticate, logout
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import AuthenticationFailed, ValidationError
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.throttles import (
    LoginRateThrottle,
    PasswordResetConfirmRateThrottle,
    PasswordResetRateThrottle,
    RegisterRateThrottle,
    VerifyEmailRateThrottle,
)
from apps.accounts.tokens import issue_token
from apps.common.exceptions import require_fields
from apps.common.services import log_action

from .serializers import (
    LoginSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegisterSerializer,
    UserProfileSerializer,
    UserUpdateSerializer,
    VerifyEmailSerializer,
)


class RegisterView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [RegisterRateThrottle]

    def post(self, request):
        require_fields(request.data, ('email', 'username', 'password'))
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        log_action(None, user, 'user.registered', 'user', user.id, request=request)
        return Response(UserProfileSerializer(user).data, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [LoginRateThrottle]

    def post(self, request):
        require_fields(request.data, ('email', 'password'))
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = authenticate(
            request=request,
            username=serializer.validated_data['email'],
            password=serializer.validated_data['password'],
        )
        if user is None:
            raise AuthenticationFailed('Invalid email or password.')
        token = issue_token(user)
        return Response({'token': token.key, 'user': UserProfileSerializer(user).data})


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        logout(request)
        return Response({'detail': 'Successfully logged out.'})


class PasswordResetRequestView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [PasswordResetRateThrottle]

    def post(self, request):
        require_fields(request.data, ('email',))
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(email=serializer.validated_data['email']).first()
        if user is not None:
            token = uuid.uuid4()
            user.password_reset_token = token
            user.password_reset_sent_at = timezone.now()
            user.save(
                update_fields=[
                    'password_reset_token',
                    'password_reset_sent_at',
                    'updated_at',
                ]
            )
            send_mail(
                'Reset your SMARTBIZ password',
                (
                    'Use this link to reset your password: '
                    f'{settings.PASSWORD_RESET_URL_TEMPLATE.format(token=token)}'
                ),
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
                fail_silently=True,
            )
            log_action(
                None,
                user,
                'user.password_reset_requested',
                'user',
                user.id,
                request=request,
            )
        return Response({'detail': 'If the email exists, a password reset link has been sent.'})


class PasswordResetConfirmView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [PasswordResetConfirmRateThrottle]

    def post(self, request):
        require_fields(request.data, ('token', 'new_password'))
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(
            password_reset_token=serializer.validated_data['token']
        ).first()
        timeout_seconds = int(getattr(settings, 'PASSWORD_RESET_TIMEOUT_SECONDS', 3600))
        if user is None:
            raise ValidationError({'token': 'Invalid or expired password reset token.'})
        sent_at = user.password_reset_sent_at
        if sent_at is None or timezone.now() - sent_at > timedelta(seconds=timeout_seconds):
            raise ValidationError({'token': 'Invalid or expired password reset token.'})
        Token.objects.filter(user=user).delete()
        user.set_password(serializer.validated_data['new_password'])
        user.password_reset_token = None
        user.password_reset_sent_at = None
        user.save(
            update_fields=[
                'password',
                'password_reset_token',
                'password_reset_sent_at',
                'updated_at',
            ]
        )
        log_action(None, user, 'user.password_changed', 'user', user.id, request=request)
        return Response({'detail': 'Password has been reset.'})


class VerifyEmailView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = [VerifyEmailRateThrottle]

    def post(self, request):
        require_fields(request.data, ('token',))
        serializer = VerifyEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = User.objects.filter(
            email_verification_token=serializer.validated_data['token']
        ).first()
        if user is None:
            raise ValidationError({'token': 'Invalid verification token.'})
        if not user.email_verified:
            user.email_verified = True
            user.save(update_fields=['email_verified', 'updated_at'])
            log_action(None, user, 'user.email_verified', 'user', user.id, request=request)
        return Response(UserProfileSerializer(user).data)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserProfileSerializer(request.user).data)

    def patch(self, request):
        serializer = UserUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(UserProfileSerializer(user).data)
