from django.conf import settings


class ContentSecurityPolicyMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        response = self.get_response(request)
        if 'Content-Security-Policy' not in response:
            policy = getattr(settings, 'CONTENT_SECURITY_POLICY', '')
            if any(request.path.startswith(path) for path in settings.CSP_RELAXED_PATHS):
                policy = settings.CONTENT_SECURITY_POLICY_RELAXED
            if policy:
                response['Content-Security-Policy'] = policy
        return response
