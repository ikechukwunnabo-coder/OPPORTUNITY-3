from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import viewsets
from rest_framework.filters import OrderingFilter, SearchFilter

from apps.audit.models import AuditLog
from apps.audit.serializers import AuditLogSerializer
from apps.common.permissions import IsBusinessMember
from apps.common.viewsets import BusinessScopedViewSetMixin


class AuditLogViewSet(BusinessScopedViewSetMixin, viewsets.ReadOnlyModelViewSet):
    queryset = AuditLog.objects.select_related('business', 'user')
    serializer_class = AuditLogSerializer
    permission_classes = [IsBusinessMember]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['action', 'entity_type', 'user__email']
    filterset_fields = ['action', 'entity_type']
