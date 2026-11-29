from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.response import Response

from apps.common.permissions import CanManageCustomers, IsBusinessMember
from apps.common.viewsets import BusinessScopedViewSetMixin
from apps.customers.models import Customer
from apps.customers.serializers import (
    CustomerPaymentSerializer,
    CustomerSaleSerializer,
    CustomerSerializer,
    RepaymentSerializer,
    resolved_business,
)
from apps.customers.services import customer_balance, customer_transaction_history, record_debt_repayment


class CustomerViewSet(BusinessScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Customer.objects.select_related('business').filter(is_deleted=False)
    serializer_class = CustomerSerializer
    permission_classes = [IsBusinessMember, CanManageCustomers]
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    search_fields = ['name', 'phone', 'email']
    filterset_fields = ['is_active']

    def get_serializer_class(self):
        if self.action == 'repayments':
            return RepaymentSerializer
        return CustomerSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        customer = Customer.objects.create(
            business=resolved_business(request),
            name=data['name'],
            phone=data['phone'],
            email=data.get('email', ''),
            address=data.get('address', ''),
            credit_limit=data.get('credit_limit', '0'),
            is_active=data.get('is_active', True),
        )
        output = CustomerSerializer(customer, context=self.get_serializer_context())
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)

    def perform_update(self, serializer):
        serializer.validated_data.pop('business', None)
        serializer.save()

    def perform_destroy(self, instance):
        instance.soft_delete()

    @action(detail=True, methods=['get'])
    def history(self, request, pk=None):
        customer = self.get_object()
        history = customer_transaction_history(customer)
        context = self.get_serializer_context()
        return Response(
            {
                'sales': CustomerSaleSerializer(history['sales'], many=True, context=context).data,
                'payments': CustomerPaymentSerializer(history['payments'], many=True, context=context).data,
            }
        )

    @action(detail=True, methods=['get'])
    def balance(self, request, pk=None):
        customer = self.get_object()
        value = str(customer_balance(customer))
        return Response(
            {
                'balance': value,
                'balance_amount': value,
                'customer': str(customer.id),
                'credit_limit': str(customer.credit_limit),
            }
        )

    @action(detail=True, methods=['post'])
    def repayments(self, request, pk=None):
        customer = self.get_object()
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        payment = record_debt_repayment(
            customer,
            data['amount'],
            direction=data.get('direction'),
            method=data.get('method', 'cash'),
            payment_date=data.get('payment_date'),
            reference=data.get('reference', ''),
            idempotency_key=data.get('idempotency_key', ''),
            currency=data.get('currency', 'NGN'),
            recorded_by=request.user,
            request=request,
        )
        output = CustomerPaymentSerializer(payment, context=self.get_serializer_context())
        return Response(output.data, status=status.HTTP_201_CREATED)
