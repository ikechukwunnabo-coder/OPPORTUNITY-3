import hashlib
import uuid
from datetime import timedelta

from django.conf import settings
from django.utils import timezone
from rest_framework.authtoken.models import Token


def hash_reset_token(token):
    return hashlib.sha256(str(token).encode('utf-8')).hexdigest()


def issue_password_reset_token(user):
    raw_token = str(uuid.uuid4())
    user.password_reset_token = hash_reset_token(raw_token)
    user.password_reset_sent_at = timezone.now()
    user.save(
        update_fields=['password_reset_token', 'password_reset_sent_at', 'updated_at']
    )
    return raw_token


def clear_password_reset_token(user):
    user.password_reset_token = None
    user.password_reset_sent_at = None


def issue_token(user):
    ttl_seconds = int(getattr(settings, 'AUTH_TOKEN_TTL_SECONDS', 86400))
    cutoff = timezone.now() - timedelta(seconds=ttl_seconds)
    Token.objects.filter(user=user, created__lt=cutoff).delete()
    token, _ = Token.objects.get_or_create(user=user)
    return token
