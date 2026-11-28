from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.inventory.views import (
    InventoryAdjustmentViewSet,
    InventoryMovementViewSet,
    InventoryReconciliationView,
    LowStockView,
    OpeningStockView,
    StockBalanceView,
)

app_name = 'inventory'

router = DefaultRouter()
router.register('movements', InventoryMovementViewSet, basename='movement')
router.register('adjustments', InventoryAdjustmentViewSet, basename='adjustment')

urlpatterns = [
    path('opening-stock/', OpeningStockView.as_view(), name='opening-stock'),
    path('balance/', StockBalanceView.as_view(), name='balance'),
    path('low-stock/', LowStockView.as_view(), name='low-stock'),
    path('reconciliation/', InventoryReconciliationView.as_view(), name='reconciliation'),
    path('', include(router.urls)),
]
