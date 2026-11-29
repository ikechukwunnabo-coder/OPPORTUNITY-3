import uuid
from datetime import timedelta

import pytest
from django.core import mail
from django.core.cache import cache
from django.test import override_settings
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.settings import api_settings
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.accounts.services import LOGIN_FAILURE_LIMIT, login_failure_cache_key
from apps.accounts.tokens import hash_reset_token
from apps.audit.models import AuditLog
from conftest import raw_reset_token


@pytest.mark.django_db
def test_expired_api_token_is_rejected_and_deleted(user):
    token = Token.objects.create(user=user)
    Token.objects.filter(pk=token.pk).update(created=timezone.now() - timedelta(days=2))
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')

    response = client.get('/api/auth/me/')

    assert response.status_code == 401
    assert not Token.objects.filter(pk=token.pk).exists()


@pytest.mark.django_db
def test_session_cookie_cannot_authenticate_api_requests(user):
    client = APIClient()
    client.force_login(user)

    response = client.get('/api/auth/me/')

    assert response.status_code in (401, 403)


@pytest.mark.django_db
def test_expired_password_reset_token_is_rejected(user):
    raw_token = str(uuid.uuid4())
    user.password_reset_token = hash_reset_token(raw_token)
    user.password_reset_sent_at = timezone.now() - timedelta(hours=2)
    user.save(update_fields=['password_reset_token', 'password_reset_sent_at', 'updated_at'])

    response = APIClient().post(
        '/api/auth/password-reset-confirm/',
        {'token': raw_token, 'new_password': 'ChangedPass123!'},
        format='json',
    )

    assert response.status_code == 400
    user.refresh_from_db()
    assert user.check_password('TestPass123!')
    assert user.password_reset_token is not None


@pytest.mark.django_db
@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
def test_password_reset_token_is_single_use_and_revokes_api_tokens(user):
    token = Token.objects.create(user=user)
    client = APIClient()
    assert client.post(
        '/api/auth/password-reset/',
        {'email': user.email},
        format='json',
    ).status_code == 200
    user.refresh_from_db()
    reset_token = raw_reset_token(mail.outbox[0])
    assert user.password_reset_token == hash_reset_token(reset_token)

    assert client.post(
        '/api/auth/password-reset-confirm/',
        {'token': reset_token, 'new_password': 'ChangedPass123!'},
        format='json',
    ).status_code == 200
    assert client.post(
        '/api/auth/password-reset-confirm/',
        {'token': reset_token, 'new_password': 'AnotherPass123!'},
        format='json',
    ).status_code == 400
    assert not Token.objects.filter(pk=token.pk).exists()
    assert len(mail.outbox) == 1


@pytest.mark.django_db
@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
def test_password_reset_link_uses_configured_frontend_url(user):
    with override_settings(
        PASSWORD_RESET_URL_TEMPLATE='https://app.example.test/reset#token={token}'
    ):
        response = APIClient().post(
            '/api/auth/password-reset/',
            {'email': user.email},
            format='json',
        )
        assert response.status_code == 200
        assert 'https://app.example.test/reset#token=' in mail.outbox[0].body


@pytest.mark.django_db
def test_login_is_rate_limited(user):
    cache.clear()
    limit = int(api_settings.DEFAULT_THROTTLE_RATES['login'].split('/')[0])
    client = APIClient()
    for _ in range(limit):
        response = client.post(
            '/api/auth/login/',
            {'email': user.email, 'password': 'WrongPass123!'},
            format='json',
        )
        assert response.status_code in (401, 403, 429)

    response = client.post(
        '/api/auth/login/',
        {'email': user.email, 'password': 'TestPass123!'},
        format='json',
    )
    assert response.status_code == 429
    cache.clear()


@pytest.mark.django_db
@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
def test_weak_password_is_rejected_on_registration_and_reset(user):
    response = APIClient().post(
        '/api/auth/register/',
        {
            'email': 'weak@example.com',
            'username': 'weakuser',
            'password': 'Short1!',
            'accept_terms': True,
            'accept_privacy': True,
        },
        format='json',
    )
    assert response.status_code == 400
    assert not User.objects.filter(email='weak@example.com').exists()

    client = APIClient()
    assert client.post(
        '/api/auth/password-reset/', {'email': user.email}, format='json'
    ).status_code == 200
    raw_token = raw_reset_token(mail.outbox[0])
    response = client.post(
        '/api/auth/password-reset-confirm/',
        {'token': raw_token, 'new_password': 'Short1!'},
        format='json',
    )
    assert response.status_code == 400
    user.refresh_from_db()
    assert user.check_password('TestPass123!')
    assert user.password_reset_token is not None


@pytest.mark.django_db
@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
def test_registration_sends_verification_email():
    response = APIClient().post(
        '/api/auth/register/',
        {
            'email': 'verify@example.com',
            'username': 'verifyuser',
            'password': 'TestPass123!',
            'accept_terms': True,
            'accept_privacy': True,
        },
        format='json',
    )
    assert response.status_code == 201
    assert len(mail.outbox) == 1
    assert 'verify-email#token=' in mail.outbox[0].body


@pytest.mark.django_db
@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
def test_resend_verification_and_email_change_send_verification_email(user, auth_client):
    assert auth_client.post('/api/auth/resend-verification/', {}, format='json').status_code == 200
    assert len(mail.outbox) == 1
    original_token = user.email_verification_token

    response = auth_client.patch(
        '/api/auth/me/', {'email': 'changed@example.com'}, format='json'
    )
    assert response.status_code == 200
    assert len(mail.outbox) == 2
    user.refresh_from_db()
    assert user.email_verification_token != original_token
    assert user.email_verified is False


@pytest.mark.django_db
def test_verification_token_is_single_use(user):
    token = str(user.email_verification_token)
    client = APIClient()

    assert client.post('/api/auth/verify-email/', {'token': token}, format='json').status_code == 200
    assert client.post('/api/auth/verify-email/', {'token': token}, format='json').status_code == 400
    user.refresh_from_db()
    assert user.email_verified is True
    assert str(user.email_verification_token) != token


@pytest.mark.django_db
@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
def test_password_reset_token_is_hashed_at_rest(user):
    assert APIClient().post(
        '/api/auth/password-reset/', {'email': user.email}, format='json'
    ).status_code == 200
    raw_token = raw_reset_token(mail.outbox[0])
    user.refresh_from_db()
    assert user.password_reset_token == hash_reset_token(raw_token)
    assert user.password_reset_token != raw_token


@pytest.mark.django_db
def test_repeated_failed_logins_lock_account_with_safe_audit_metadata(user):
    cache.clear()
    client = APIClient()
    for _ in range(LOGIN_FAILURE_LIMIT):
        response = client.post(
            '/api/auth/login/',
            {'email': user.email, 'password': 'WrongPass123!'},
            format='json',
        )
        assert response.status_code in (401, 403, 429)

    assert client.post(
        '/api/auth/login/',
        {'email': user.email, 'password': 'TestPass123!'},
        format='json',
    ).status_code == 429

    failures = AuditLog.objects.filter(action='auth.login_failed')
    assert failures.count() == LOGIN_FAILURE_LIMIT
    failure = failures.order_by('-created_at').first()
    assert user.email not in str(failure.changes)
    assert 'WrongPass123!' not in str(failure.changes)
    assert len(failure.changes['email_hash']) == 16
    cache.clear()


@pytest.mark.django_db
def test_successful_login_clears_failure_counter(user):
    cache.clear()
    client = APIClient()
    client.post(
        '/api/auth/login/',
        {'email': user.email, 'password': 'WrongPass123!'},
        format='json',
    )
    assert cache.get(login_failure_cache_key(user.email)) == 1

    assert client.post(
        '/api/auth/login/',
        {'email': user.email, 'password': 'TestPass123!'},
        format='json',
    ).status_code == 200
    assert cache.get(login_failure_cache_key(user.email)) is None
    cache.clear()
