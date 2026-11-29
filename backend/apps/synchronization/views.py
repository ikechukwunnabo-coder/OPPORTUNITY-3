from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.response import Response

from apps.common.permissions import CanManageSync, IsBusinessMember
from apps.common.viewsets import BusinessScopedViewSetMixin
from apps.synchronization.models import SyncOperation
from apps.synchronization.serializers import SyncOperationSerializer, resolved_business


class SyncOperationViewSet(BusinessScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = SyncOperation.objects.select_related('business')
    serializer_class = SyncOperationSerializer
    permission_classes = [IsBusinessMember, CanManageSync]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['entity_type', 'operation', 'idempotency_key']
    filterset_fields = ['status', 'entity_type']

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        idempotency_key = data['idempotency_key']
        existing = self.get_queryset().filter(idempotency_key=idempotency_key).first()
        if existing is not None:
            output = SyncOperationSerializer(existing, context=self.get_serializer_context())
            return Response(output.data, status=status.HTTP_200_OK)
        if SyncOperation.objects.filter(idempotency_key=idempotency_key).exists():
            raise PermissionDenied('This idempotency key belongs to another business.')
        data.pop('business', None)
        operation = SyncOperation.objects.create(business=resolved_business(request), **data)
        output = SyncOperationSerializer(operation, context=self.get_serializer_context())
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)

    def perform_update(self, serializer):
        serializer.validated_data.pop('business', None)
        serializer.save()

    @action(detail=True, methods=['post'])
    def retry(self, request, pk=None):
        operation = self.get_object()
        operation.attempts += 1
        operation.status = 'pending'
        operation.save(update_fields=['attempts', 'status', 'updated_at'])
        output = SyncOperationSerializer(operation, context=self.get_serializer_context())
        return Response(output.data)
