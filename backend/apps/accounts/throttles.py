from rest_framework.throttling import AnonRateThrottle

from apps.accounts.services import email_fingerprint


class AuthRateThrottle(AnonRateThrottle):
    pass


class EmailScopedRateThrottle(AuthRateThrottle):
    def get_cache_key(self, request, view):
        data = getattr(request, 'data', None)
        email = data.get('email') if hasattr(data, 'get') else None
        if not isinstance(email, str) or not email.strip():
            ident = self.get_ident(request)
        else:
            ident = email_fingerprint(email)
        return self.cache_format % {'scope': self.scope, 'ident': ident}


class RegisterRateThrottle(AuthRateThrottle):
    scope = 'register'


class LoginRateThrottle(EmailScopedRateThrottle):
    scope = 'login'


class PasswordResetRateThrottle(EmailScopedRateThrottle):
    scope = 'password_reset'


class PasswordResetConfirmRateThrottle(AuthRateThrottle):
    scope = 'password_reset_confirm'


class VerifyEmailRateThrottle(AuthRateThrottle):
    scope = 'verify_email'
