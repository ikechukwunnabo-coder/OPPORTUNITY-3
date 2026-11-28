import uuid

from decimal import Decimal

from django.utils import timezone


MONEY_ZERO = Decimal('0.00')
QUANTITY_ZERO = Decimal('0.000')
SENSITIVE_KEYS = {
    'password',
    'new_password',
    'old_password',
    'password_confirm',
    'confirm_password',
    'token',
    'access_token',
    'refresh_token',
    'secret',
    'secret_key',
    'api_key',
    'authorization',
}
REDACTED = '[REDACTED]'


def sanitize_changes(value):
    if isinstance(value, dict):
        return {
            key: REDACTED if str(key).strip().lower() in SENSITIVE_KEYS else sanitize_changes(item)
            for key, item in value.items()
        }
    if isinstance(value, (list, tuple)):
        return [sanitize_changes(item) for item in value]
    return value


def generate_reference(prefix, model=None, business=None):
    while True:
        candidate = f'{prefix}-{timezone.now():%Y%m%d}-{uuid.uuid4().hex[:8].upper()}'
        if model is None:
            return candidate
        queryset = model.objects.filter(reference=candidate)
        if business is not None:
            queryset = queryset.filter(business=business)
        if not queryset.exists():
            return candidate


def decimal_string(value):
    return str(value or Decimal('0'))


def log_action(business, user, action, entity_type, entity_id=None, changes=None, request=None):
    from apps.audit.models import AuditLog

    ip_address = None
    user_agent = ''
    if request is not None:
        forwarded = request.META.get('HTTP_X_FORWARDED_FOR', '')
        ip_address = forwarded.split(',')[0].strip() or request.META.get('REMOTE_ADDR')
        user_agent = request.META.get('HTTP_USER_AGENT', '')

    return AuditLog.objects.create(
        business=business,
        user=user,
        action=action,
        entity_type=entity_type,
        entity_id=entity_id,
        changes=sanitize_changes(changes or {}),
        ip_address=ip_address,
        user_agent=user_agent,
    )
