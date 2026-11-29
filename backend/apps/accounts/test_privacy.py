import pytest
from django.utils import timezone
from rest_framework.authtoken.models import Token
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.audit.models import AuditLog
from apps.sales.models import Sale


@pytest.mark.django_db
def test_registration_requires_explicit_terms_and_privacy_acceptance():
    base = {
        'email': 'consent@example.com',
        'username': 'consentuser',
        'password': 'TestPass123!',
    }
    missing_terms = APIClient().post(
        '/api/auth/register/', {**base, 'accept_privacy': True}, format='json'
    )
    assert missing_terms.status_code == 400
    assert 'accept_terms' in missing_terms.data['error']['details']

    missing_privacy = APIClient().post(
        '/api/auth/register/', {**base, 'accept_terms': True}, format='json'
    )
    assert missing_privacy.status_code == 400
    assert 'accept_privacy' in missing_privacy.data['error']['details']

    assert not User.objects.filter(email=base['email']).exists()


@pytest.mark.django_db
def test_privacy_export_returns_user_data(auth_client, user, business):
    Sale.objects.create(
        business=business,
        reference='PRIV-EXPORT-001',
        sale_date=timezone.now(),
        total_amount='1000.00',
    )
    response = auth_client.get('/api/auth/privacy/export/')
    assert response.status_code == 200
    assert response['Content-Disposition'].endswith('smartbiz-data-export.json"')
    assert response.data['user']['email'] == user.email
    assert response.data['user']['terms_accepted'] is False
    assert [item['slug'] for item in response.data['businesses']] == [business.slug]
    assert response.data['memberships'][0]['role'] == 'owner'
    assert response.data['subscriptions'][0]['status'] == 'trial'


@pytest.mark.django_db
def test_privacy_export_requires_authentication(business):
    assert APIClient().get('/api/auth/privacy/export/').status_code == 401


@pytest.mark.django_db
def test_anonymise_deidentifies_user_revokes_tokens_and_keeps_records(user, business):
    token = Token.objects.create(user=user)
    sale = Sale.objects.create(
        business=business,
        reference='PRIV-ANON-001',
        sale_date=timezone.now(),
        total_amount='2500.00',
    )
    AuditLog.objects.create(
        business=business,
        user=user,
        action='sale.created',
        entity_type='sale',
        entity_id=sale.id,
    )
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f'Token {token.key}')

    response = client.post('/api/auth/privacy/anonymise/', {}, format='json')
    assert response.status_code == 200

    user.refresh_from_db()
    assert user.email.startswith('anonymised-') and user.email.endswith('@invalid.local')
    assert user.username.startswith('anonymised-')
    assert user.phone == ''
    assert user.email_verified is False
    assert user.anonymised_at is not None
    assert not user.has_usable_password()
    assert user.is_active is False
    assert not Token.objects.filter(user=user).exists()

    assert Sale.objects.filter(id=sale.id).exists()
    assert AuditLog.objects.filter(entity_id=sale.id).exists()
    assert AuditLog.objects.filter(action='user.anonymised', user=user).exists()
    business.refresh_from_db()
    assert business.owner_id == user.id

    assert client.post('/api/auth/privacy/anonymise/', {}, format='json').status_code == 401
