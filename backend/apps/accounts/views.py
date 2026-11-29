import uuid
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import authenticate, logout
from django.core.mail import send_mail
from django.utils import timezone
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.exceptions import AuthenticationFailed, Throttled, ValidationError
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
from apps.accounts.services import (
    LOGIN_LOCKOUT_SECONDS,
    account_is_locked,
    clear_login_failures,
    register_failed_login,
    send_verification_email,
)
from apps.accounts.tokens import (
    clear_password_reset_token,
    hash_reset_token,
    issue_password_reset_token,
    issue_token,
)
from apps.businesses.models import Business, BusinessMembership, BusinessSettings, SubscriptionRecord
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
        send_verification_email(user)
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
        email = serializer.validated_data['email']
        if account_is_locked(email):
            raise Throttled(wait=LOGIN_LOCKOUT_SECONDS)
        user = authenticate(
            request=request,
            username=email,
            password=serializer.validated_data['password'],
        )
        if user is None:
            register_failed_login(email, request=request)
            raise AuthenticationFailed('Invalid email or password.')
        clear_login_failures(email)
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
            token = issue_password_reset_token(user)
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
        raw_token = request.data.get('token')
        user = None
        if isinstance(raw_token, str):
            try:
                uuid.UUID(raw_token)
            except (ValueError, TypeError, AttributeError):
                pass
            else:
                user = User.objects.filter(
                    password_reset_token=hash_reset_token(raw_token)
                ).first()
        serializer = PasswordResetConfirmSerializer(
            data=request.data, context={'user': user}
        )
        serializer.is_valid(raise_exception=True)
        timeout_seconds = int(getattr(settings, 'PASSWORD_RESET_TIMEOUT_SECONDS', 3600))
        if user is None:
            raise ValidationError({'token': 'Invalid or expired password reset token.'})
        sent_at = user.password_reset_sent_at
        if sent_at is None or timezone.now() - sent_at > timedelta(seconds=timeout_seconds):
            raise ValidationError({'token': 'Invalid or expired password reset token.'})
        Token.objects.filter(user=user).delete()
        user.set_password(serializer.validated_data['new_password'])
        clear_password_reset_token(user)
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
        newly_verified = not user.email_verified
        user.email_verified = True
        user.email_verification_token = uuid.uuid4()
        user.save(update_fields=['email_verified', 'email_verification_token', 'updated_at'])
        if newly_verified:
            log_action(None, user, 'user.email_verified', 'user', user.id, request=request)
        return Response(UserProfileSerializer(user).data)


class ResendVerificationView(APIView):
    permission_classes = [IsAuthenticated]
    throttle_classes = [VerifyEmailRateThrottle]

    def post(self, request):
        send_verification_email(request.user)
        log_action(
            None,
            request.user,
            'user.verification_resent',
            'user',
            request.user.id,
            request=request,
        )
        return Response({'detail': 'If needed, a verification email has been sent.'})


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserProfileSerializer(request.user).data)

    def patch(self, request):
        email = str(request.data.get('email', '')).strip().lower()
        email_changed = bool(email) and email != request.user.email
        serializer = UserUpdateSerializer(request.user, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        if email_changed:
            send_verification_email(user)
            log_action(
                None,
                user,
                'user.email_changed',
                'user',
                user.id,
                request=request,
            )
        return Response(UserProfileSerializer(user).data)


class PrivacyExportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        businesses = Business.objects.filter(owner=user)
        memberships = BusinessMembership.objects.filter(user=user).select_related('business')
        subscriptions = SubscriptionRecord.objects.filter(
            business_id__in=BusinessMembership.objects.filter(user=user).values_list(
                'business_id', flat=True
            )
        ).select_related('plan')
        payload = {
            'generated_at': timezone.now().isoformat(),
            'user': UserProfileSerializer(user).data,
            'businesses': [
                {
                    'id': str(item.id),
                    'name': item.name,
                    'slug': item.slug,
                    'email': item.email,
                    'phone': item.phone,
                    'currency': item.currency,
                    'timezone': item.timezone,
                }
                for item in businesses
            ],
            'memberships': [
                {
                    'business': str(item.business_id),
                    'business_name': item.business.name,
                    'role': item.role,
                    'is_active': item.is_active,
                }
                for item in memberships
            ],
            'settings': [
                {
                    'business': str(item.business_id),
                    'low_stock_threshold': str(item.low_stock_threshold),
                    'tax_enabled': item.tax_enabled,
                    'tax_rate': str(item.tax_rate),
                    'receipt_footer': item.receipt_footer,
                    'invoice_prefix': item.invoice_prefix,
                }
                for item in BusinessSettings.objects.filter(
                    business_id__in=[item.business_id for item in memberships]
                )
            ],
            'subscriptions': [
                {
                    'business': str(item.business_id),
                    'plan': item.plan.name,
                    'status': item.status,
                    'starts_at': item.starts_at.isoformat(),
                    'expires_at': item.expires_at.isoformat() if item.expires_at else None,
                }
                for item in subscriptions
            ],
            'audit_events': [
                {
                    'action': item.action,
                    'entity_type': item.entity_type,
                    'created_at': item.created_at.isoformat(),
                }
                for item in user.audit_logs.all().order_by('created_at')
            ],
            'note': 'Audit and financial records are retained for legal and accounting purposes.',
        }
        response = Response(payload)
        response['Content-Disposition'] = 'attachment; filename="smartbiz-data-export.json"'
        return response

    def post(self, request):
        return self.get(request)


class PrivacyAnonymiseView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        if user.anonymised_at is not None:
            return Response({'detail': 'This account has already been anonymised.'})

        anonymised_at = timezone.now()
        log_action(
            None,
            user,
            'user.anonymised',
            'user',
            user.id,
            {'anonymised_at': anonymised_at.isoformat()},
            request,
        )
        Token.objects.filter(user=user).delete()
        suffix = uuid.uuid4().hex[:12]
        user.email = f'anonymised-{suffix}@invalid.local'
        user.username = f'anonymised-{suffix}'
        user.phone = ''
        user.email_verified = False
        user.email_verification_token = uuid.uuid4()
        user.password_reset_token = None
        user.password_reset_sent_at = None
        user.set_unusable_password()
        user.is_active = False
        user.anonymised_at = anonymised_at
        user.save(
            update_fields=[
                'email',
                'username',
                'phone',
                'email_verified',
                'email_verification_token',
                'password_reset_token',
                'password_reset_sent_at',
                'password',
                'is_active',
                'anonymised_at',
                'updated_at',
            ]
        )
        return Response(
            {'detail': 'Your account has been anonymised and all active sessions were revoked.'}
        )
