from datetime import timedelta

from django.conf import settings
from django.utils import timezone
from rest_framework.authtoken.models import Token


def issue_token(user):
    ttl_seconds = int(getattr(settings, 'AUTH_TOKEN_TTL_SECONDS', 86400))
    cutoff = timezone.now() - timedelta(seconds=ttl_seconds)
    Token.objects.filter(user=user, created__lt=cutoff).delete()
    token, _ = Token.objects.get_or_create(user=user)
    return token
