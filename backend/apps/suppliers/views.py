from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.response import Response

from apps.common.permissions import CanManageCustomers, IsBusinessMember
from apps.common.viewsets import BusinessScopedViewSetMixin
from apps.purchases.serializers import PurchaseSerializer
from apps.suppliers.models import Supplier
from apps.suppliers.serializers import SupplierSerializer, resolved_business
from apps.suppliers.services import supplier_balance, supplier_purchase_history


class SupplierViewSet(BusinessScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Supplier.objects.select_related('business').filter(is_deleted=False)
    serializer_class = SupplierSerializer
    permission_classes = [IsBusinessMember, CanManageCustomers]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['name', 'phone']
    filterset_fields = ['is_active']

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        data.pop('business', None)
        supplier = Supplier.objects.create(business=resolved_business(request), **data)
        output = SupplierSerializer(supplier, context=self.get_serializer_context())
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)

    def perform_update(self, serializer):
        serializer.validated_data.pop('business', None)
        serializer.save()

    def perform_destroy(self, instance):
        instance.soft_delete()

    @action(detail=True, methods=['get'])
    def balance(self, request, pk=None):
        supplier = self.get_object()
        value = str(supplier_balance(supplier))
        return Response(
            {
                'balance': value,
                'balance_amount': value,
                'supplier': str(supplier.id),
            }
        )

    @action(detail=True, methods=['get'], url_path='purchase-history')
    def purchase_history(self, request, pk=None):
        supplier = self.get_object()
        history = supplier_purchase_history(supplier).filter(business=supplier.business)
        data = PurchaseSerializer(history, many=True, context=self.get_serializer_context()).data
        return Response({'purchases': data, 'count': len(data), 'results': data})
