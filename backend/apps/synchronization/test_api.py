from uuid import uuid4

import pytest
from django.urls import include, path
from rest_framework import status

from apps.synchronization.models import SyncOperation

urlpatterns = [
    path('api/sync/', include('apps.synchronization.urls')),
]

pytestmark = [pytest.mark.django_db, pytest.mark.urls(__name__)]


@pytest.fixture
def sync_operation(business, product):
    return SyncOperation.objects.create(
        business=business,
        entity_type='product',
        entity_id=product.id,
        operation='update',
        idempotency_key='sync-operation-001',
        payload={'name': 'Ankara wax print'},
        status='failed',
        attempts=1,
        last_error='timeout',
    )


@pytest.fixture
def operation_payload(business):
    return {
        'business': str(business.id),
        'entity_type': 'supplier',
        'entity_id': str(uuid4()),
        'operation': 'create',
        'idempotency_key': 'sync-operation-create-001',
        'payload': {'name': 'New supplier'},
        'status': 'pending',
    }


class TestSynchronizationApi:
    def test_operation_crud_and_filters(self, auth_client, sync_operation, operation_payload):
        created = auth_client.post('/api/sync/operations/', operation_payload, format='json')

        assert created.status_code == status.HTTP_201_CREATED
        assert created.data['business'] == str(sync_operation.business_id)
        assert created.data['status'] == 'pending'
        assert created.data['attempts'] == 0
        assert created.data['payload'] == {'name': 'New supplier'}

        listed = auth_client.get('/api/sync/operations/')
        assert listed.status_code == status.HTTP_200_OK
        assert len(listed.data['results']) == 2

        failed = auth_client.get('/api/sync/operations/?status=failed')
        assert [row['id'] for row in failed.data['results']] == [str(sync_operation.id)]

        products = auth_client.get('/api/sync/operations/?entity_type=product')
        assert [row['id'] for row in products.data['results']] == [str(sync_operation.id)]

        operation_id = created.data['id']
        detail = auth_client.get(f'/api/sync/operations/{operation_id}/')
        assert detail.status_code == status.HTTP_200_OK
        assert detail.data['id'] == operation_id

        updated = auth_client.patch(
            f'/api/sync/operations/{operation_id}/',
            {'status': 'synced', 'synced_at': '2026-01-15T10:00:00Z'},
            format='json',
        )
        assert updated.status_code == status.HTTP_200_OK
        assert updated.data['status'] == 'synced'

        deleted = auth_client.delete(f'/api/sync/operations/{operation_id}/')
        assert deleted.status_code == status.HTTP_204_NO_CONTENT
        assert not SyncOperation.objects.filter(id=operation_id).exists()

    def test_duplicate_idempotency_key_is_safe(self, auth_client, operation_payload):
        first = auth_client.post('/api/sync/operations/', operation_payload, format='json')
        repeat = auth_client.post('/api/sync/operations/', operation_payload, format='json')

        assert first.status_code == status.HTTP_201_CREATED
        assert repeat.status_code == status.HTTP_200_OK
        assert repeat.data['id'] == first.data['id']
        assert SyncOperation.objects.filter(idempotency_key=operation_payload['idempotency_key']).count() == 1

    def test_prefixed_offline_entity_id_is_normalized(self, auth_client, operation_payload):
        canonical_id = operation_payload['entity_id']
        payload = dict(operation_payload)
        payload['entity_id'] = f'sale-{canonical_id}'

        response = auth_client.post('/api/sync/operations/', payload, format='json')

        assert response.status_code == status.HTTP_201_CREATED
        assert response.data['entity_id'] == canonical_id
        assert str(SyncOperation.objects.get(id=response.data['id']).entity_id) == canonical_id

    def test_idempotency_key_cannot_be_reused_by_another_business(
        self,
        auth_client,
        other_auth_client,
        other_business,
        operation_payload,
    ):
        assert auth_client.post('/api/sync/operations/', operation_payload, format='json').status_code == status.HTTP_201_CREATED
        foreign_payload = dict(operation_payload)
        foreign_payload['business'] = str(other_business.id)

        assert (
            other_auth_client.post('/api/sync/operations/', foreign_payload, format='json').status_code
            == status.HTTP_403_FORBIDDEN
        )

    def test_retry_increments_attempts_and_sets_pending(self, auth_client, sync_operation):
        response = auth_client.post(f'/api/sync/operations/{sync_operation.id}/retry/', {}, format='json')

        assert response.status_code == status.HTTP_200_OK
        assert response.data['attempts'] == 2
        assert response.data['status'] == 'pending'
        sync_operation.refresh_from_db()
        assert sync_operation.attempts == 2
        assert sync_operation.status == 'pending'

        second = auth_client.post(f'/api/sync/operations/{sync_operation.id}/retry/', {}, format='json')
        assert second.data['attempts'] == 3

    def test_cross_business_denial(
        self,
        auth_client,
        other_auth_client,
        sync_operation,
        business,
        other_business,
        operation_payload,
    ):
        assert other_auth_client.get('/api/sync/operations/').data['results'] == []
        assert other_auth_client.get(f'/api/sync/operations/{sync_operation.id}/').status_code == status.HTTP_404_NOT_FOUND
        assert (
            other_auth_client.post(
                f'/api/sync/operations/{sync_operation.id}/retry/',
                {},
                format='json',
            ).status_code
            == status.HTTP_404_NOT_FOUND
        )
        assert (
            other_auth_client.patch(
                f'/api/sync/operations/{sync_operation.id}/',
                {'status': 'synced'},
                format='json',
            ).status_code
            == status.HTTP_404_NOT_FOUND
        )
        assert (
            other_auth_client.delete(f'/api/sync/operations/{sync_operation.id}/').status_code
            == status.HTTP_404_NOT_FOUND
        )

        foreign_payload = dict(operation_payload)
        foreign_payload['business'] = str(other_business.id)
        foreign_payload['idempotency_key'] = 'sync-operation-foreign-001'
        assert (
            auth_client.post('/api/sync/operations/', foreign_payload, format='json').status_code
            == status.HTTP_403_FORBIDDEN
        )
        assert (
            other_auth_client.post('/api/sync/operations/', operation_payload, format='json').status_code
            == status.HTTP_403_FORBIDDEN
        )
