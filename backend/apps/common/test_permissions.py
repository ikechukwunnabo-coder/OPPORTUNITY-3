import pytest
from django.test import RequestFactory

from apps.audit.models import AuditLog
from apps.common.services import client_ip, log_action


@pytest.mark.django_db
@pytest.mark.parametrize(
    'url',
    [
        '/api/products/products/?business=not-a-uuid',
        '/api/sales/sales/?business=not-a-uuid',
        '/api/expenses/expenses/?business=not-a-uuid',
        '/api/reports/dashboard/?business=not-a-uuid',
        '/api/businesses/me/?business=not-a-uuid',
        '/api/inventory/reconciliation/?business=not-a-uuid',
    ],
)
def test_malformed_business_identifier_returns_400(auth_client, url):
    response = auth_client.get(url)

    assert response.status_code == 400
    assert response.data['error']['code'] == 'validation_error'


@pytest.mark.django_db
def test_malformed_business_identifier_in_write_payload_returns_400(auth_client):
    response = auth_client.post(
        '/api/products/products/',
        {
            'business': 'not-a-uuid',
            'name': 'Invalid',
            'sku': 'INVALID-001',
            'selling_price': '10.00',
        },
        format='json',
    )

    assert response.status_code == 400


def test_client_ip_uses_nginx_real_ip_and_ignores_forwarded_chain():
    request = RequestFactory().get(
        '/',
        HTTP_X_REAL_IP='203.0.113.10',
        HTTP_X_FORWARDED_FOR='198.51.100.99, 203.0.113.10',
        REMOTE_ADDR='127.0.0.1',
    )

    assert client_ip(request) == '203.0.113.10'


def test_client_ip_rejects_malformed_forwarded_values():
    request = RequestFactory().get('/', HTTP_X_REAL_IP='not-an-ip', REMOTE_ADDR='127.0.0.1')

    assert client_ip(request) == '127.0.0.1'


@pytest.mark.django_db
def test_log_action_records_validated_client_ip(user):
    request = RequestFactory().post('/', HTTP_X_REAL_IP='203.0.113.20')

    log_action(None, user, 'security.ip_test', 'user', user.id, request=request)

    record = AuditLog.objects.get(action='security.ip_test')
    assert str(record.ip_address) == '203.0.113.20'
