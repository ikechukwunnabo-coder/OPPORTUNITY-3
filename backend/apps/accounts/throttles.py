from rest_framework.throttling import AnonRateThrottle


class AuthRateThrottle(AnonRateThrottle):
    pass


class RegisterRateThrottle(AuthRateThrottle):
    scope = 'register'


class LoginRateThrottle(AuthRateThrottle):
    scope = 'login'


class PasswordResetRateThrottle(AuthRateThrottle):
    scope = 'password_reset'


class PasswordResetConfirmRateThrottle(AuthRateThrottle):
    scope = 'password_reset_confirm'


class VerifyEmailRateThrottle(AuthRateThrottle):
    scope = 'verify_email'
