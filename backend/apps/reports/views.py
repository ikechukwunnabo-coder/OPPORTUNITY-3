from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.permissions import IsBusinessMember
from apps.reports.serializers import (
    ReportQuerySerializer,
    decimal_to_string,
    resolve_report_business,
)
from apps.reports.services import (
    customer_debt_report,
    dashboard,
    expense_summary,
    inventory_summary,
    profit_and_loss,
    sales_summary,
)


class ScopedIsBusinessMember(IsBusinessMember):
    def has_permission(self, request, view):
        try:
            return super().has_permission(request, view)
        except (ValueError, TypeError, DjangoValidationError):
            return False


class ReportView(APIView):
    permission_classes = [ScopedIsBusinessMember]
    service = None
    accepts_dates = False

    def get(self, request, *args, **kwargs):
        serializer = ReportQuerySerializer(
            data=request.query_params,
            context={'request': request, 'view': self},
        )
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        business = resolve_report_business(request, data.get('business'))
        if self.accepts_dates:
            result = self.service(
                business,
                date_from=data.get('date_from'),
                date_to=data.get('date_to'),
            )
        else:
            result = self.service(business)
        return Response(decimal_to_string(result))


class SalesSummaryView(ReportView):
    service = staticmethod(sales_summary)
    accepts_dates = True


class ExpenseSummaryView(ReportView):
    service = staticmethod(expense_summary)
    accepts_dates = True


class InventorySummaryView(ReportView):
    service = staticmethod(inventory_summary)


class CustomerDebtsView(ReportView):
    service = staticmethod(customer_debt_report)


class ProfitAndLossView(ReportView):
    service = staticmethod(profit_and_loss)
    accepts_dates = True


class DashboardView(ReportView):
    service = staticmethod(dashboard)
