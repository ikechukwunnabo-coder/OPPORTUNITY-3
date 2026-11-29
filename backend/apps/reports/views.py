import csv
import io

from django.core.exceptions import ValidationError as DjangoValidationError
from django.http import HttpResponse
from rest_framework.response import Response

from apps.common.permissions import CanExportReports, IsBusinessMember
from apps.common.services import csv_safe
from apps.common.viewsets import SubscriptionEntitlementAPIView
from apps.sales.models import Sale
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


class ReportView(SubscriptionEntitlementAPIView):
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


class SalesCsvExportView(ReportView):
    permission_classes = [ScopedIsBusinessMember, CanExportReports]

    def get(self, request, *args, **kwargs):
        serializer = ReportQuerySerializer(
            data=request.query_params,
            context={'request': request, 'view': self},
        )
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        business = resolve_report_business(request, data.get('business'))
        sales = Sale.objects.filter(business=business, status='completed').select_related('customer')
        if data.get('date_from'):
            sales = sales.filter(sale_date__gte=data['date_from'])
        if data.get('date_to'):
            sales = sales.filter(sale_date__date__lte=data['date_to'])

        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow([
            'reference',
            'sale_date',
            'customer',
            'status',
            'total_amount',
            'paid_amount',
            'balance_amount',
        ])
        for sale in sales.order_by('sale_date', 'reference'):
            writer.writerow([
                csv_safe(sale.reference),
                sale.sale_date.isoformat(),
                csv_safe(sale.customer.name if sale.customer else ''),
                sale.status,
                str(sale.total_amount),
                str(sale.paid_amount),
                str(sale.balance_amount),
            ])

        response = HttpResponse(output.getvalue(), content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = (
            f'attachment; filename="smartbiz-sales-{business.slug}.csv"'
        )
        return response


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
