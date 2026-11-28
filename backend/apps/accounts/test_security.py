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
    user.password_reset_token = uuid.uuid4()
    user.password_reset_sent_at = timezone.now() - timedelta(hours=2)
    user.save(update_fields=['password_reset_token', 'password_reset_sent_at', 'updated_at'])

    response = APIClient().post(
        '/api/auth/password-reset-confirm/',
        {'token': str(user.password_reset_token), 'new_password': 'ChangedPass123!'},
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
    reset_token = str(user.password_reset_token)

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
        PASSWORD_RESET_URL_TEMPLATE='https://app.example.test/reset?token={token}'
    ):
        response = APIClient().post(
            '/api/auth/password-reset/',
            {'email': user.email},
            format='json',
        )
        assert response.status_code == 200
        assert 'https://app.example.test/reset?token=' in mail.outbox[0].body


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
        assert response.status_code in (401, 403)

    response = client.post(
        '/api/auth/login/',
        {'email': user.email, 'password': 'TestPass123!'},
        format='json',
    )
    assert response.status_code == 429
    cache.clear()
