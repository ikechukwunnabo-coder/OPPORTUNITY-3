from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.response import Response

from apps.common.permissions import CanRecordPayments, CanRecordSales, IsBusinessMember
from apps.common.viewsets import BusinessScopedViewSetMixin
from apps.customers.models import Customer
from apps.purchases.models import Purchase
from apps.sales.models import Payment, Sale
from apps.sales.serializers import (
    PaymentCreateSerializer,
    PaymentSerializer,
    SaleCreateSerializer,
    SaleReturnSerializer,
    SaleSerializer,
    VoidSerializer,
    resolved_business,
)
from apps.sales.services import create_sale, record_payment, return_sale, void_sale
from apps.suppliers.models import Supplier


class SaleViewSet(BusinessScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Sale.objects.select_related('customer', 'business', 'created_by').prefetch_related(
        'items',
        'payments',
    )
    permission_classes = [IsBusinessMember, CanRecordSales]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['reference', 'notes', 'customer__name']
    filterset_fields = ['status', 'currency', 'customer']

    def get_serializer_class(self):
        if self.action == 'create':
            return SaleCreateSerializer
        if self.action == 'void':
            return VoidSerializer
        if self.action in ('returns', 'return_sale'):
            return SaleReturnSerializer
        return SaleSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        business = resolved_business(request)
        customer = None
        if data.get('customer'):
            customer = Customer.objects.filter(id=data['customer'], business=business, is_deleted=False).first()
            if customer is None:
                raise ValidationError({'customer': 'Customer is not available in this business.'})
        sale = create_sale(
            business,
            customer,
            data.get('sale_date'),
            data['items'],
            payments=data.get('payments'),
            discount_amount=data.get('discount_amount', '0'),
            tax_amount=data.get('tax_amount', '0'),
            currency=data.get('currency', 'NGN'),
            notes=data.get('notes', ''),
            created_by=request.user,
            reference=data.get('reference', ''),
            idempotency_key=data.get('idempotency_key', ''),
            request=request,
        )
        output = SaleSerializer(sale, context=self.get_serializer_context())
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)

    @action(detail=True, methods=['post'])
    def void(self, request, pk=None):
        sale = self.get_object()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        sale = void_sale(
            sale,
            reason=serializer.validated_data.get('reason', ''),
            performed_by=request.user,
            request=request,
        )
        return Response(SaleSerializer(sale, context=self.get_serializer_context()).data)

    @action(detail=True, methods=['get'])
    def receipt(self, request, pk=None):
        sale = self.get_object()
        data = dict(SaleSerializer(sale, context=self.get_serializer_context()).data)
        payload = dict(data)
        payload.update(
            {
                'sale': data,
                'items': data['items'],
                'payments': data['payments'],
                'balance': data['balance_amount'],
            }
        )
        return Response(payload)

    @action(detail=True, methods=['post'], url_path='returns')
    def returns(self, request, pk=None):
        sale = self.get_object()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        sale = return_sale(
            sale,
            data['items'],
            reason=data.get('reason', ''),
            refund_method=data.get('refund_method', 'cash'),
            payment_date=data.get('payment_date'),
            reference=data.get('reference', ''),
            idempotency_key=data.get('idempotency_key', ''),
            performed_by=request.user,
            request=request,
        )
        return Response(SaleSerializer(sale, context=self.get_serializer_context()).data, status=status.HTTP_200_OK)


class PaymentViewSet(BusinessScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Payment.objects.select_related(
        'business',
        'sale',
        'purchase',
        'customer',
        'supplier',
        'recorded_by',
    )
    serializer_class = PaymentSerializer
    permission_classes = [IsBusinessMember, CanRecordPayments]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['reference', 'sale__reference', 'customer__name']
    filterset_fields = ['payment_type', 'direction', 'method', 'sale', 'customer']

    def get_serializer_class(self):
        if self.action == 'create':
            return PaymentCreateSerializer
        return PaymentSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        business = resolved_business(request)
        sale = None
        purchase = None
        customer = None
        supplier = None
        if data.get('sale'):
            sale = Sale.objects.filter(id=data['sale'], business=business).first()
            if sale is None:
                raise ValidationError({'sale': 'Sale is not available in this business.'})
        if data.get('purchase'):
            purchase = Purchase.objects.filter(id=data['purchase'], business=business).first()
            if purchase is None:
                raise ValidationError({'purchase': 'Purchase is not available in this business.'})
        if data.get('customer'):
            customer = Customer.objects.filter(id=data['customer'], business=business, is_deleted=False).first()
            if customer is None:
                raise ValidationError({'customer': 'Customer is not available in this business.'})
        if data.get('supplier'):
            supplier = Supplier.objects.filter(id=data['supplier'], business=business, is_deleted=False).first()
            if supplier is None:
                raise ValidationError({'supplier': 'Supplier is not available in this business.'})
        payment = record_payment(
            business,
            data['payment_type'],
            data['amount'],
            direction=data.get('direction'),
            method=data.get('method', 'cash'),
            payment_date=data.get('payment_date'),
            customer=customer,
            supplier=supplier,
            sale=sale,
            purchase=purchase,
            reference=data.get('reference', ''),
            idempotency_key=data.get('idempotency_key', ''),
            currency=data.get('currency', 'NGN'),
            recorded_by=request.user,
            request=request,
        )
        output = PaymentSerializer(payment, context=self.get_serializer_context())
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)
