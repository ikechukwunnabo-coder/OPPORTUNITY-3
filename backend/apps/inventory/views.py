from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.db.models import F

from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import status, viewsets
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.response import Response

from apps.businesses.models import BusinessMembership
from apps.common.permissions import CanManageInventory, IsBusinessMember, requested_business_id
from apps.common.viewsets import (
    BusinessScopedViewSetMixin,
    SubscriptionEntitlementAPIView,
)
from apps.inventory.models import InventoryAdjustment, InventoryMovement
from apps.inventory.serializers import (
    InventoryAdjustmentSerializer,
    InventoryMovementSerializer,
    OpeningStockSerializer,
)
from apps.inventory.services import apply_adjustment, apply_movement, get_stock_balance, reconcile_inventory
from apps.products.models import Product
from apps.products.serializers import ProductSerializer


def active_business_ids(user):
    return BusinessMembership.objects.filter(
        user=user,
        is_active=True,
        business__is_active=True,
    ).values_list('business_id', flat=True)


def get_scoped_product(request, view, product_id):
    queryset = Product.objects.filter(
        business_id__in=active_business_ids(request.user),
        is_deleted=False,
    )
    business_id = requested_business_id(view)
    if business_id:
        queryset = queryset.filter(business_id=business_id)
    try:
        return queryset.get(id=product_id)
    except (DjangoValidationError, ValueError, TypeError):
        raise ValidationError({'product': 'Invalid product identifier.'})
    except Product.DoesNotExist:
        raise NotFound('Product was not found.')


class InventoryMovementViewSet(BusinessScopedViewSetMixin, viewsets.ReadOnlyModelViewSet):
    queryset = InventoryMovement.objects.select_related('business', 'product', 'performed_by')
    serializer_class = InventoryMovementSerializer
    permission_classes = [IsBusinessMember]
    filter_backends = [DjangoFilterBackend]
    filterset_fields = ('product', 'movement_type')

    def get_queryset(self):
        return super().get_queryset().filter(business__is_active=True).select_related(
            'business',
            'product',
            'performed_by',
        )


class InventoryAdjustmentViewSet(BusinessScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = InventoryAdjustment.objects.select_related('business', 'product', 'performed_by')
    serializer_class = InventoryAdjustmentSerializer
    permission_classes = [IsBusinessMember, CanManageInventory]

    def get_queryset(self):
        return super().get_queryset().filter(business__is_active=True).select_related(
            'business',
            'product',
            'performed_by',
        )

    @transaction.atomic
    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        business = serializer.validated_data['business']
        adjustment = serializer.save(
            business=business,
            performed_by=request.user,
            status='draft',
        )
        try:
            apply_adjustment(adjustment, performed_by=request.user)
        except ValueError as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        adjustment.refresh_from_db()
        output = self.get_serializer(adjustment)
        headers = self.get_success_headers(output.data)
        return Response(output.data, status=status.HTTP_201_CREATED, headers=headers)

    def perform_update(self, serializer):
        serializer.save(business=serializer.instance.business)


class OpeningStockView(SubscriptionEntitlementAPIView):
    permission_classes = [IsBusinessMember, CanManageInventory]

    def post(self, request, *args, **kwargs):
        serializer = OpeningStockSerializer(
            data=request.data,
            context={'request': request, 'view': self},
        )
        serializer.is_valid(raise_exception=True)
        product = serializer.validated_data['product']
        try:
            movement = apply_movement(
                product,
                'opening',
                serializer.validated_data['quantity'],
                serializer.validated_data['unit_cost'],
                business=product.business,
                performed_by=request.user,
                note=serializer.validated_data['note'],
            )
        except ValueError as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        return Response(
            InventoryMovementSerializer(movement).data,
            status=status.HTTP_201_CREATED,
        )


class StockBalanceView(SubscriptionEntitlementAPIView):
    permission_classes = [IsBusinessMember]

    def get(self, request, *args, **kwargs):
        product_id = request.query_params.get('product')
        if not product_id:
            raise ValidationError({'product': 'This field is required.'})
        product = get_scoped_product(request, self, product_id)
        return Response(
            {
                'product': str(product.id),
                'product_id': str(product.id),
                'name': product.name,
                'sku': product.sku,
                'stock_quantity': str(product.stock_quantity),
                'ledger_balance': str(get_stock_balance(product)),
                'units': product.unit,
            }
        )


class LowStockView(SubscriptionEntitlementAPIView):
    permission_classes = [IsBusinessMember]

    def get(self, request, *args, **kwargs):
        queryset = Product.objects.filter(
            business_id__in=active_business_ids(request.user),
            is_deleted=False,
            track_inventory=True,
            stock_quantity__lte=F('reorder_level'),
        )
        business_id = requested_business_id(self)
        if business_id:
            queryset = queryset.filter(business_id=business_id)
        serializer = ProductSerializer(
            queryset,
            many=True,
            context={'request': request, 'view': self},
        )
        return Response(serializer.data)


class InventoryReconciliationView(SubscriptionEntitlementAPIView):
    permission_classes = [IsBusinessMember]

    def get(self, request, *args, **kwargs):
        business_id = requested_business_id(self)
        memberships = BusinessMembership.objects.filter(
            user=request.user, is_active=True, business__is_active=True
        ).select_related('business')
        if business_id:
            memberships = memberships.filter(business_id=business_id)
        membership = memberships.first()
        if membership is None:
            raise ValidationError({'business': 'You do not have access to this business.'})
        product_id = request.query_params.get('product')
        data = reconcile_inventory(membership.business, product_id=product_id)
        from apps.reports.serializers import decimal_to_string

        return Response(decimal_to_string(data))
