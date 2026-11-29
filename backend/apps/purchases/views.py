from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.response import Response

from apps.common.permissions import CanManageFinances, IsBusinessMember
from apps.common.viewsets import BusinessScopedViewSetMixin
from apps.purchases.models import Purchase
from apps.purchases.serializers import (
    PurchaseCreateSerializer,
    PurchasePaymentRecordSerializer,
    PurchaseSerializer,
    SupplierPaymentSerializer,
    VoidSerializer,
    resolved_business,
)
from apps.purchases.services import create_purchase, record_supplier_payment, void_purchase
from apps.suppliers.models import Supplier


class PurchaseViewSet(
    BusinessScopedViewSetMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.CreateModelMixin,
    viewsets.GenericViewSet,
):
    queryset = Purchase.objects.select_related('business', 'supplier', 'created_by').prefetch_related(
        'items',
        'payments',
    )
    permission_classes = [IsBusinessMember, CanManageFinances]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['reference', 'notes', 'supplier__name']
    filterset_fields = ['status', 'currency', 'supplier']

    def get_serializer_class(self):
        if self.action == 'create':
            return PurchaseCreateSerializer
        if self.action == 'supplier_payments':
            return SupplierPaymentSerializer
        if self.action == 'void':
            return VoidSerializer
        return PurchaseSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        business = resolved_business(request)
        supplier = None
        if data.get('supplier'):
            supplier = Supplier.objects.filter(id=data['supplier'], business=business, is_deleted=False).first()
            if supplier is None:
                raise ValidationError({'supplier': 'Supplier is not available in this business.'})
        purchase = create_purchase(
            business,
            supplier,
            data.get('purchase_date'),
            data['items'],
            payments=data.get('payments'),
            tax_amount=data.get('tax_amount', '0'),
            currency=data.get('currency', 'NGN'),
            notes=data.get('notes', ''),
            created_by=request.user,
            reference=data.get('reference', ''),
            request=request,
        )
        output = PurchaseSerializer(purchase, context=self.get_serializer_context())
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)

    @action(detail=True, methods=['post'], url_path='supplier-payments')
    def supplier_payments(self, request, pk=None):
        purchase = self.get_object()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        payment = record_supplier_payment(
            purchase,
            data['amount'],
            method=data.get('method', 'cash'),
            payment_date=data.get('payment_date'),
            reference=data.get('reference', ''),
            idempotency_key=data.get('idempotency_key', ''),
            currency=data.get('currency') or purchase.currency,
            recorded_by=request.user,
            request=request,
        )
        output = PurchasePaymentRecordSerializer(payment, context=self.get_serializer_context())
        return Response(output.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=['post'])
    def void(self, request, pk=None):
        purchase = self.get_object()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        purchase = void_purchase(
            purchase,
            reason=serializer.validated_data.get('reason', ''),
            performed_by=request.user,
            request=request,
        )
        return Response(PurchaseSerializer(purchase, context=self.get_serializer_context()).data)
