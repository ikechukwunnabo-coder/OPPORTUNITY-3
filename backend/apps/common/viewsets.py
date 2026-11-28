from apps.common.permissions import requested_business_id


class BusinessScopedViewSetMixin:
    def get_queryset(self):
        queryset = super().get_queryset()
        user = self.request.user

        if not user or not user.is_authenticated:
            return queryset.none()

        business_id = requested_business_id(self)
        if business_id:
            return queryset.filter(business_id=business_id).distinct()

        return queryset.filter(
            business__memberships__user=user,
            business__memberships__is_active=True,
        ).distinct()
