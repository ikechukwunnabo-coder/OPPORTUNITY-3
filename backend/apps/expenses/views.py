from django.core.exceptions import ValidationError as DjangoValidationError
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import viewsets
from rest_framework.filters import SearchFilter

from apps.common.permissions import CanManageFinances, IsBusinessMember
from apps.common.viewsets import BusinessScopedViewSetMixin
from apps.expenses.models import Expense, ExpenseCategory
from apps.expenses.serializers import (
    ExpenseCategorySerializer,
    ExpenseSerializer,
    scoped_datetime_bounds,
)


class ScopedIsBusinessMember(IsBusinessMember):
    def has_permission(self, request, view):
        try:
            return super().has_permission(request, view)
        except (ValueError, TypeError, DjangoValidationError):
            return False


class ExpenseScopedViewSet(BusinessScopedViewSetMixin, viewsets.ModelViewSet):
    queryset = Expense.objects.all()
    permission_classes = [ScopedIsBusinessMember, CanManageFinances]
    filter_backends = [DjangoFilterBackend, SearchFilter]

    def get_queryset(self):
        return super().get_queryset().filter(is_deleted=False, business__is_active=True)

    def perform_create(self, serializer):
        serializer.save(
            business=serializer.validated_data['business'],
            recorded_by=self.request.user,
        )

    def perform_update(self, serializer):
        serializer.save(business=serializer.instance.business)

    def perform_destroy(self, instance):
        instance.soft_delete()


class ExpenseCategoryViewSet(ExpenseScopedViewSet):
    queryset = ExpenseCategory.objects.select_related('business')
    serializer_class = ExpenseCategorySerializer
    search_fields = ('name', 'description')

    def perform_create(self, serializer):
        serializer.save(business=serializer.validated_data['business'])


class ExpenseViewSet(ExpenseScopedViewSet):
    queryset = Expense.objects.select_related('business', 'category', 'recorded_by')
    serializer_class = ExpenseSerializer
    search_fields = ('description', 'reference')
    filterset_fields = ('category', 'currency', 'payment_method')

    def get_queryset(self):
        queryset = super().get_queryset()
        bounds = scoped_datetime_bounds(self.request.query_params)
        if bounds.get('date_from') is not None:
            queryset = queryset.filter(expense_date__gte=bounds['date_from'])
        if bounds.get('date_to') is not None:
            queryset = queryset.filter(expense_date__lte=bounds['date_to'])
        return queryset
