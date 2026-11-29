from rest_framework.exceptions import APIException, ValidationError
from rest_framework.response import Response
from rest_framework.views import exception_handler

from apps.common.services import sanitize_changes


class SubscriptionInactive(APIException):
    status_code = 403
    default_detail = (
        'Your subscription is inactive or has expired. Review your plan in Settings '
        'to restore access to business features.'
    )
    default_code = 'subscription_inactive'
    error_code = 'subscription_inactive'


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return Response(
            {
                'error': {
                    'code': 'server_error',
                    'message': 'An unexpected error occurred.',
                    'details': {},
                }
            },
            status=500,
        )

    status_code = response.status_code
    details = sanitize_changes(response.data)
    if isinstance(details, dict):
        details = {
            key: value
            for key, value in details.items()
            if str(key).lower() not in ('traceback', 'exception')
        }
    if isinstance(details, dict) and list(details.keys()) == ['detail']:
        message = str(details['detail'])
    elif status_code == 400:
        message = 'The submitted data is invalid.'
    elif status_code == 403:
        message = 'You do not have access to this resource.'
    elif status_code == 404:
        message = 'The requested resource was not found.'
    else:
        message = 'The request could not be completed.'

    response.data = {
        'error': {
            'code': getattr(exc, 'error_code', None) or code_for_status(status_code),
            'message': message,
            'details': details,
        }
    }
    return response


def code_for_status(status_code):
    return {
        400: 'validation_error',
        401: 'authentication_required',
        403: 'permission_denied',
        404: 'not_found',
        405: 'method_not_allowed',
        409: 'conflict',
        429: 'rate_limited',
    }.get(status_code, 'request_failed')


def require_fields(data, fields):
    missing = [field for field in fields if field not in data or data[field] in (None, '')]
    if missing:
        raise ValidationError({field: 'This field is required.' for field in missing})
