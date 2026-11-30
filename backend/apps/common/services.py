import ipaddress
import re
import uuid

from datetime import date, datetime, time
from decimal import Decimal

from django.utils import timezone


HEX_COLOR_PATTERN = re.compile(r'^#[0-9A-Fa-f]{6}$')
DEFAULT_BRAND_PRIMARY = '#142B4A'
DEFAULT_BRAND_ACCENT = '#C9A45C'
DARK_FOREGROUND = '#0B1F36'
LIGHT_FOREGROUND = '#FFFFFF'
MIN_TEXT_CONTRAST = 4.5
MIN_ACCENT_DISTINCTION = 1.25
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
    if isinstance(value, (Decimal, uuid.UUID)):
        return str(value)
    if isinstance(value, (datetime, date, time)):
        return value.isoformat()
    return value


def csv_safe(value):
    text = '' if value is None else str(value)
    stripped = text.lstrip()
    if stripped and stripped[0] in ('=', '+', '-', '@'):
        return "'" + text
    if any(ord(character) < 32 or ord(character) == 127 for character in text):
        return "'" + text
    return text


def client_ip(request):
    if request is None:
        return None
    for candidate in (request.META.get('HTTP_X_REAL_IP'), request.META.get('REMOTE_ADDR')):
        try:
            return str(ipaddress.ip_address(str(candidate).strip()))
        except (ValueError, AttributeError):
            continue
    return None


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


def normalize_hex_color(value):
    if not isinstance(value, str) or not HEX_COLOR_PATTERN.fullmatch(value.strip()):
        return None
    return value.strip().upper()


def hex_channels(value):
    normalized = normalize_hex_color(value)
    if normalized is None:
        return None
    return tuple(int(normalized[index:index + 2], 16) for index in (1, 3, 5))


def relative_luminance(value):
    channels = hex_channels(value)
    if channels is None:
        return None
    linear = []
    for channel in channels:
        value = channel / 255
        linear.append(value / 12.92 if value <= 0.03928 else ((value + 0.055) / 1.055) ** 2.4)
    red, green, blue = linear
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue


def contrast_ratio(first, second):
    first_luminance = relative_luminance(first)
    second_luminance = relative_luminance(second)
    if first_luminance is None or second_luminance is None:
        return 0
    lighter = max(first_luminance, second_luminance)
    darker = min(first_luminance, second_luminance)
    return (lighter + 0.05) / (darker + 0.05)


def foreground_for(value):
    light_contrast = contrast_ratio(value, LIGHT_FOREGROUND)
    dark_contrast = contrast_ratio(value, DARK_FOREGROUND)
    if light_contrast >= dark_contrast:
        return LIGHT_FOREGROUND, light_contrast
    return DARK_FOREGROUND, dark_contrast


def validate_brand_colors(primary, accent):
    normalized_primary = normalize_hex_color(primary)
    normalized_accent = normalize_hex_color(accent)
    if normalized_primary is None or normalized_accent is None:
        return None
    _, primary_contrast = foreground_for(normalized_primary)
    _, accent_contrast = foreground_for(normalized_accent)
    if primary_contrast < MIN_TEXT_CONTRAST or accent_contrast < MIN_TEXT_CONTRAST:
        return None
    if contrast_ratio(normalized_primary, normalized_accent) < MIN_ACCENT_DISTINCTION:
        return None
    return {'primary': normalized_primary, 'accent': normalized_accent}


def log_action(business, user, action, entity_type, entity_id=None, changes=None, request=None):
    from apps.audit.models import AuditLog

    ip_address = client_ip(request)
    user_agent = request.META.get('HTTP_USER_AGENT', '') if request is not None else ''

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
