from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    response = exception_handler(exc, context)
    if response is None:
        return None

    status_code = response.status_code
    details = response.data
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
            'code': code_for_status(status_code),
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
