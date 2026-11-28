from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.products.views import ProductCategoryViewSet, ProductViewSet

app_name = 'products'

router = DefaultRouter()
router.register('categories', ProductCategoryViewSet, basename='category')
router.register('products', ProductViewSet, basename='product')

urlpatterns = [
    path('', include(router.urls)),
]
