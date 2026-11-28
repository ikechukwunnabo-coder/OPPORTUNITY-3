from uuid import UUID

from rest_framework.permissions import BasePermission

from apps.businesses.models import BusinessMembership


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
        if not candidate:
            continue
        value = str(candidate)
        try:
            return str(UUID(value))
        except ValueError:
            return value
    return None


class IsBusinessMember(BasePermission):
    message = 'You are not a member of this business.'

    def has_permission(self, request, view):
        user = request.user
        if not user or not user.is_authenticated:
            return False

        business_id = requested_business_id(view)
        if not business_id:
            return True

        return BusinessMembership.objects.filter(
            business_id=business_id,
            user=user,
            is_active=True,
        ).exists()

    def has_object_permission(self, request, view, obj):
        business = getattr(obj, 'business', None)
        if business is None:
            return hasattr(obj, 'user') and obj.user_id == request.user.id

        return BusinessMembership.objects.filter(
            business_id=business.id,
            user=request.user,
            is_active=True,
        ).exists()
