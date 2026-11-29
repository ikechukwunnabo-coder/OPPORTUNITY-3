from uuid import UUID

from rest_framework.exceptions import ValidationError
from rest_framework.permissions import SAFE_METHODS, BasePermission

from apps.businesses.models import Business, BusinessMembership

ADMIN_ROLES = frozenset({'owner', 'admin'})
MANAGEMENT_ROLES = ADMIN_ROLES | {'manager'}
SALES_ROLES = MANAGEMENT_ROLES | {'cashier'}
ACCOUNTING_ROLES = MANAGEMENT_ROLES | {'accountant'}
STAFF_ROLES = SALES_ROLES | {'accountant'}
ALL_ROLES = STAFF_ROLES | {'viewer'}


def requested_business_id(view):
    request = getattr(view, 'request', None)
    if request is None:
        return None

    candidates = [
        view.kwargs.get('business_pk'),
        view.kwargs.get('business_id'),
        request.query_params.get('business'),
        request.data.get('business') if hasattr(request, 'data') else None,
    ]
    for candidate in candidates:
        if candidate is None or candidate == '':
            continue
        if isinstance(candidate, (dict, list, tuple)):
            raise ValidationError({'business': 'Invalid business identifier.'})
        value = str(candidate).strip()
        if not value:
            continue
        try:
            return str(UUID(value))
        except (ValueError, TypeError, AttributeError) as exc:
            raise ValidationError({'business': 'Invalid business identifier.'}) from exc
    return None


def active_memberships(user):
    return BusinessMembership.objects.filter(
        user=user,
        is_active=True,
        business__is_active=True,
    ).select_related('business')


def membership_for(request, view, obj=None):
    user = getattr(request, 'user', None)
    if not user or not user.is_authenticated:
        return None

    memberships = active_memberships(user)
    requested = requested_business_id(view)
    object_business_id = None
    if obj is not None:
        if isinstance(obj, Business):
            object_business_id = str(obj.id)
        else:
            business = getattr(obj, 'business', None)
            object_business_id = getattr(business, 'id', None) or getattr(obj, 'business_id', None)
            if object_business_id is not None:
                object_business_id = str(object_business_id)

    if requested and object_business_id and requested != object_business_id:
        return None

    target = object_business_id or requested
    if target:
        return memberships.filter(business_id=target).first()
    return memberships.order_by('created_at').first()


class IsBusinessMember(BasePermission):
    message = 'You are not a member of this business.'

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        business_id = requested_business_id(view)
        if not business_id:
            return True

        return active_memberships(user).filter(business_id=business_id).exists()

    def has_object_permission(self, request, view, obj):
        business = getattr(obj, 'business', None)
        if business is None:
            if isinstance(obj, Business):
                business = obj
            else:
                return hasattr(obj, 'user') and obj.user_id == request.user.id

        return active_memberships(request.user).filter(business=business).exists()


class IsBusinessRole(BasePermission):
    message = 'Your role does not allow this action.'
    allowed_roles = frozenset()
    enforce_on_safe_methods = False

    def roles_for(self, view):
        return self.allowed_roles

    def has_permission(self, request, view):
        if request.method in SAFE_METHODS and not self.enforce_on_safe_methods:
            return True
        membership = membership_for(request, view)
        if membership is None:
            return True
        return membership.role in self.roles_for(view)

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS and not self.enforce_on_safe_methods:
            return True
        membership = membership_for(request, view, obj)
        if membership is None:
            return True
        return membership.role in self.roles_for(view)


class CanManageBusiness(IsBusinessRole):
    allowed_roles = MANAGEMENT_ROLES


class CanManageProducts(IsBusinessRole):
    allowed_roles = MANAGEMENT_ROLES


class CanManageInventory(IsBusinessRole):
    allowed_roles = MANAGEMENT_ROLES


class CanRecordSales(IsBusinessRole):
    allowed_roles = SALES_ROLES

    def roles_for(self, view):
        if getattr(view, 'action', None) in ('void', 'returns'):
            return MANAGEMENT_ROLES
        return self.allowed_roles


class CanRecordPayments(IsBusinessRole):
    allowed_roles = STAFF_ROLES


class CanManageFinances(IsBusinessRole):
    allowed_roles = ACCOUNTING_ROLES

    def roles_for(self, view):
        if getattr(view, 'action', None) in ('void', 'supplier_payments'):
            return MANAGEMENT_ROLES
        return self.allowed_roles


class CanManageCustomers(IsBusinessRole):
    allowed_roles = STAFF_ROLES


class CanManageSync(IsBusinessRole):
    allowed_roles = STAFF_ROLES


class CanExportReports(IsBusinessRole):
    allowed_roles = ACCOUNTING_ROLES
    enforce_on_safe_methods = True
