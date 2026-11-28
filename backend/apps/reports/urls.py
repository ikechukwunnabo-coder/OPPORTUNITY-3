from django.urls import path

from apps.reports.views import (
    CustomerDebtsView,
    DashboardView,
    ExpenseSummaryView,
    InventorySummaryView,
    ProfitAndLossView,
    SalesCsvExportView,
    SalesSummaryView,
)

app_name = 'reports'

urlpatterns = [
    path('sales-summary/', SalesSummaryView.as_view(), name='sales-summary'),
    path('sales-export/', SalesCsvExportView.as_view(), name='sales-export'),
    path('expense-summary/', ExpenseSummaryView.as_view(), name='expense-summary'),
    path('inventory-summary/', InventorySummaryView.as_view(), name='inventory-summary'),
    path('customer-debts/', CustomerDebtsView.as_view(), name='customer-debts'),
    path('profit-and-loss/', ProfitAndLossView.as_view(), name='profit-and-loss'),
    path('dashboard/', DashboardView.as_view(), name='dashboard'),
]
