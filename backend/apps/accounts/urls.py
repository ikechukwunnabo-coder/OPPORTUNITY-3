from django.urls import path

from . import views

app_name = 'accounts'

urlpatterns = [
    path('register/', views.RegisterView.as_view(), name='register'),
    path('login/', views.LoginView.as_view(), name='login'),
    path('logout/', views.LogoutView.as_view(), name='logout'),
    path('password-reset/', views.PasswordResetRequestView.as_view(), name='password-reset'),
    path(
        'password-reset-confirm/',
        views.PasswordResetConfirmView.as_view(),
        name='password-reset-confirm',
    ),
    path('verify-email/', views.VerifyEmailView.as_view(), name='verify-email'),
    path(
        'resend-verification/',
        views.ResendVerificationView.as_view(),
        name='resend-verification',
    ),
    path('me/', views.MeView.as_view(), name='me'),
    path('privacy/export/', views.PrivacyExportView.as_view(), name='privacy-export'),
    path('privacy/anonymise/', views.PrivacyAnonymiseView.as_view(), name='privacy-anonymise'),
]
