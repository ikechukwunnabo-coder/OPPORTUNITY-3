from django.urls import path

from . import views

app_name = 'businesses'

urlpatterns = [
    path('register/', views.BusinessRegisterView.as_view(), name='register'),
    path('me/', views.BusinessMeView.as_view(), name='me'),
    path('settings/', views.BusinessSettingsView.as_view(), name='settings'),
    path(
        'subscription-plans/',
        views.SubscriptionPlanListView.as_view(),
        name='subscription-plans',
    ),
    path(
        'subscription/status/',
        views.SubscriptionStatusView.as_view(),
        name='subscription-status',
    ),
]
