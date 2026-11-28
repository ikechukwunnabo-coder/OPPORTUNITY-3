from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.expenses.views import ExpenseCategoryViewSet, ExpenseViewSet

app_name = 'expenses'

router = DefaultRouter()
router.register('categories', ExpenseCategoryViewSet, basename='expensecategory')
router.register('expenses', ExpenseViewSet, basename='expense')

urlpatterns = [
    path('', include(router.urls)),
]
