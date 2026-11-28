from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.sales.views import PaymentViewSet, SaleViewSet

app_name = 'sales'

router = DefaultRouter()
router.register('sales', SaleViewSet, basename='sale')
router.register('payments', PaymentViewSet, basename='payment')

urlpatterns = [
    path('', include(router.urls)),
]
