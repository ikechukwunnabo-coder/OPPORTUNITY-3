from django.contrib import admin
from django.db import Error, connection
from django.http import JsonResponse
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView


def health(request):
    try:
        connection.ensure_connection()
    except Error:
        return JsonResponse({'status': 'error', 'database': 'unavailable'}, status=503)
    return JsonResponse({'status': 'ok', 'database': 'ok'})


urlpatterns = [
    path('admin/', admin.site.urls),
    path('health/', health),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    path('api/auth/', include(('apps.accounts.urls', 'accounts'), namespace='accounts')),
    path('api/businesses/', include(('apps.businesses.urls', 'businesses'), namespace='businesses')),
    path('api/products/', include(('apps.products.urls', 'products'), namespace='products')),
    path('api/inventory/', include(('apps.inventory.urls', 'inventory'), namespace='inventory')),
    path('api/sales/', include(('apps.sales.urls', 'sales'), namespace='sales')),
    path('api/customers/', include(('apps.customers.urls', 'customers'), namespace='customers')),
    path('api/suppliers/', include(('apps.suppliers.urls', 'suppliers'), namespace='suppliers')),
    path('api/purchases/', include(('apps.purchases.urls', 'purchases'), namespace='purchases')),
    path('api/expenses/', include(('apps.expenses.urls', 'expenses'), namespace='expenses')),
    path('api/reports/', include(('apps.reports.urls', 'reports'), namespace='reports')),
    path('api/sync/', include(('apps.synchronization.urls', 'synchronization'), namespace='synchronization')),
    path('api/audit/', include(('apps.audit.urls', 'audit'), namespace='audit')),
]
