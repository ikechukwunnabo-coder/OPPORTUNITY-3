import hashlib

from django.conf import settings
from django.core.cache import cache
from django.core.mail import send_mail

from apps.common.services import log_action

LOGIN_FAILURE_LIMIT = 5
LOGIN_LOCKOUT_SECONDS = 900


def email_fingerprint(email):
    return hashlib.sha256(str(email).strip().lower().encode('utf-8')).hexdigest()


def send_verification_email(user):
    token = str(user.email_verification_token)
    send_mail(
        'Verify your SMARTBIZ email',
        (
            'Confirm your email address with this link: '
            f'{settings.EMAIL_VERIFICATION_URL_TEMPLATE.format(token=token)}'
        ),
        settings.DEFAULT_FROM_EMAIL,
        [user.email],
        fail_silently=True,
    )


def login_failure_cache_key(email):
    return f'auth:login-failures:{email_fingerprint(email)}'


def account_is_locked(email):
    return cache.get(login_failure_cache_key(email), 0) >= LOGIN_FAILURE_LIMIT


def register_failed_login(email, request=None, user=None):
    key = login_failure_cache_key(email)
    failures = cache.get(key, 0) + 1
    cache.set(key, failures, LOGIN_LOCKOUT_SECONDS)
    log_action(
        None,
        user,
        'auth.login_failed',
        'user',
        None,
        {'email_hash': email_fingerprint(email)[:16], 'attempt': failures},
        request=request,
    )
    return failures


def clear_login_failures(email):
    cache.delete(login_failure_cache_key(email))
