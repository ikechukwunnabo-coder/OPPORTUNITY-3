from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.purchases.views import PurchaseViewSet

app_name = 'purchases'

router = DefaultRouter()
router.register('purchases', PurchaseViewSet, basename='purchase')

urlpatterns = [
    path('', include(router.urls)),
]
