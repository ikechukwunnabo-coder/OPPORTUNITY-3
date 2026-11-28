import pytest

from apps.audit.models import AuditLog
from apps.common.services import log_action, sanitize_changes


@pytest.mark.django_db
def test_log_action_redacts_sensitive_fields(user):
    log_action(
        None,
        user,
        'security.test',
        'user',
        user.id,
        changes={
            'password': 'Secret123!',
            'nested': {'token': 'abc', 'safe': 'visible'},
            'items': [{'api_key': 'hidden', 'name': 'Visible'}],
        },
    )

    record = AuditLog.objects.get(action='security.test')
    assert record.changes['password'] == '[REDACTED]'
    assert record.changes['nested']['token'] == '[REDACTED]'
    assert record.changes['nested']['safe'] == 'visible'
    assert record.changes['items'][0]['api_key'] == '[REDACTED]'
    assert record.changes['items'][0]['name'] == 'Visible'


def test_sanitize_changes_does_not_mutate_input():
    original = {'password': 'Secret123!', 'keep': 'value'}
    result = sanitize_changes(original)

    assert result == {'password': '[REDACTED]', 'keep': 'value'}
    assert original == {'password': 'Secret123!', 'keep': 'value'}
