import pytest
from django.core import mail
from django.test import override_settings
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.accounts.tokens import hash_reset_token
from conftest import raw_reset_token


@pytest.mark.django_db
def test_register_creates_user_and_returns_profile():
    response = APIClient().post(
        '/api/auth/register/',
        {
            'email': 'new@example.com',
            'username': 'newowner',
            'password': 'TestPass123!',
            'phone': '+2348010000000',
            'accept_terms': True,
            'accept_privacy': True,
        },
        format='json',
    )
    assert response.status_code == 201
    assert response.data['email'] == 'new@example.com'
    assert response.data['username'] == 'newowner'
    assert response.data['phone'] == '+2348010000000'
    assert response.data['email_verified'] is False
    assert response.data['terms_accepted'] is True
    assert response.data['privacy_accepted'] is True
    assert response.data['terms_accepted_at'] is not None
    assert response.data['privacy_accepted_at'] is not None
    user = User.objects.get(email='new@example.com')
    assert user.check_password('TestPass123!')


@pytest.mark.django_db
def test_login_returns_token_and_user(user):
    response = APIClient().post(
        '/api/auth/login/',
        {'email': user.email, 'password': 'TestPass123!'},
        format='json',
    )
    assert response.status_code == 200
    token = Token.objects.get(user=user)
    assert response.data['token'] == token.key
    assert response.data['user']['email'] == user.email
    assert response.data['user']['id'] == str(user.id)


@pytest.mark.django_db
def test_logout_deletes_user_token(user):
    token = Token.objects.create(user=user)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')
    response = client.post('/api/auth/logout/', {}, format='json')
    assert response.status_code == 200
    assert not Token.objects.filter(user=user).exists()


@pytest.mark.django_db
def test_verify_email_marks_user_verified(user):
    assert user.email_verified is False
    response = APIClient().post(
        '/api/auth/verify-email/',
        {'token': str(user.email_verification_token)},
        format='json',
    )
    assert response.status_code == 200
    user.refresh_from_db()
    assert user.email_verified is True
    assert response.data['email_verified'] is True


@pytest.mark.django_db
@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
def test_password_reset_and_confirm(user):
    client = APIClient()
    response = client.post(
        '/api/auth/password-reset/',
        {'email': user.email},
        format='json',
    )
    assert response.status_code == 200
    user.refresh_from_db()
    assert user.password_reset_token is not None
    assert len(mail.outbox) == 1
    reset_token = raw_reset_token(mail.outbox[0])
    assert user.password_reset_token == hash_reset_token(reset_token)
    assert reset_token in mail.outbox[0].body

    response = client.post(
        '/api/auth/password-reset-confirm/',
        {
            'token': reset_token,
            'new_password': 'ChangedPass123!',
        },
        format='json',
    )
    assert response.status_code == 200
    user.refresh_from_db()
    assert user.check_password('ChangedPass123!')
    assert user.password_reset_token is None


@pytest.mark.django_db
def test_me_get_and_patch(auth_client, user):
    response = auth_client.get('/api/auth/me/')
    assert response.status_code == 200
    assert response.data['id'] == str(user.id)
    assert response.data['email'] == user.email

    response = auth_client.patch(
        '/api/auth/me/',
        {'phone': '+2348011111111'},
        format='json',
    )
    assert response.status_code == 200
    user.refresh_from_db()
    assert user.phone == '+2348011111111'
