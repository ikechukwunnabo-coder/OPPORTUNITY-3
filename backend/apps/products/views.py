from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import viewsets
from rest_framework.filters import SearchFilter

from apps.common.permissions import CanManageProducts, IsBusinessMember
from apps.common.viewsets import BusinessScopedViewSetMixin
from apps.products.models import Product, ProductCategory
from apps.products.serializers import ProductCategorySerializer, ProductSerializer


class ProductScopedViewSet(BusinessScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Product.objects.all()
    permission_classes = [IsBusinessMember, CanManageProducts]
    filter_backends = [DjangoFilterBackend, SearchFilter]

    def get_queryset(self):
        return super().get_queryset().filter(is_deleted=False, business__is_active=True)

    def perform_create(self, serializer):
        serializer.save(business=serializer.validated_data['business'])

    def perform_update(self, serializer):
        serializer.save(business=serializer.instance.business)

    def perform_destroy(self, instance):
        instance.soft_delete()


class ProductCategoryViewSet(ProductScopedViewSet):
    queryset = ProductCategory.objects.select_related('business', 'parent')
    serializer_class = ProductCategorySerializer
    search_fields = ('name',)
    filterset_fields = ('is_active', 'parent')

    def get_queryset(self):
        return super().get_queryset().select_related('business', 'parent')


class ProductViewSet(ProductScopedViewSet):
    serializer_class = ProductSerializer
    search_fields = ('name', 'sku', 'barcode')
    filterset_fields = ('category', 'is_active')

    def get_queryset(self):
        return super().get_queryset().select_related('business', 'category')
