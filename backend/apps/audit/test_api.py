import pytest
from django.urls import include, path
from rest_framework import status

from apps.audit.models import AuditLog
from apps.common.services import log_action

urlpatterns = [
    path('api/audit/', include('apps.audit.urls')),
]

pytestmark = [pytest.mark.django_db, pytest.mark.urls(__name__)]


@pytest.fixture
def audit_log(business, auth_client, product):
    return log_action(
        business,
        auth_client.user,
        'product_created',
        'product',
        product.id,
        {'sku': product.sku},
    )


class TestAuditApi:
    def test_list_retrieve_and_filters(self, auth_client, audit_log):
        listed = auth_client.get('/api/audit/logs/')

        assert listed.status_code == status.HTTP_200_OK
        assert len(listed.data['results']) == 1
        assert listed.data['results'][0]['action'] == 'product_created'
        assert listed.data['results'][0]['changes'] == {'sku': audit_log.changes['sku']}

        detail = auth_client.get(f'/api/audit/logs/{audit_log.id}/')
        assert detail.status_code == status.HTTP_200_OK
        assert detail.data['entity_type'] == 'product'

        by_action = auth_client.get('/api/audit/logs/?action=product_created')
        assert [row['id'] for row in by_action.data['results']] == [str(audit_log.id)]

        by_entity = auth_client.get('/api/audit/logs/?entity_type=product')
        assert [row['id'] for row in by_entity.data['results']] == [str(audit_log.id)]

        empty = auth_client.get('/api/audit/logs/?action=missing_action')
        assert empty.data['results'] == []

    def test_logs_are_read_only(self, auth_client, audit_log):
        assert (
            auth_client.post(
                '/api/audit/logs/',
                {'action': 'fake', 'entity_type': 'product'},
                format='json',
            ).status_code
            == status.HTTP_405_METHOD_NOT_ALLOWED
        )
        assert (
            auth_client.patch(
                f'/api/audit/logs/{audit_log.id}/',
                {'action': 'changed'},
                format='json',
            ).status_code
            == status.HTTP_405_METHOD_NOT_ALLOWED
        )
        assert (
            auth_client.delete(f'/api/audit/logs/{audit_log.id}/').status_code
            == status.HTTP_405_METHOD_NOT_ALLOWED
        )
        assert AuditLog.objects.filter(id=audit_log.id, action='product_created').exists()

    def test_cross_business_denial(
        self,
        auth_client,
        other_auth_client,
        audit_log,
        business,
        other_business,
        product,
    ):
        other_log = log_action(
            other_business,
            other_auth_client.user,
            'product_created',
            'product',
            product.id,
            {'sku': 'foreign-sku'},
        )

        assert other_auth_client.get(f'/api/audit/logs/{audit_log.id}/').status_code == status.HTTP_404_NOT_FOUND
        assert auth_client.get(f'/api/audit/logs/{other_log.id}/').status_code == status.HTTP_404_NOT_FOUND

        visible_ids = [row['id'] for row in auth_client.get('/api/audit/logs/').data['results']]
        assert str(other_log.id) not in visible_ids
        assert str(audit_log.id) in visible_ids

        foreign_ids = [row['id'] for row in other_auth_client.get('/api/audit/logs/').data['results']]
        assert str(audit_log.id) not in foreign_ids
        assert str(other_log.id) in foreign_ids

        assert (
            auth_client.get(f'/api/audit/logs/?business={other_business.id}').status_code
            == status.HTTP_403_FORBIDDEN
        )
