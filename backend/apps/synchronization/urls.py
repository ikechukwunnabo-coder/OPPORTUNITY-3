from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.synchronization.views import SyncOperationViewSet

app_name = 'synchronization'

router = DefaultRouter()
router.register('operations', SyncOperationViewSet, basename='operation')

urlpatterns = [
    path('', include(router.urls)),
]
