import importlib
import os
from pathlib import Path

import pytest
from django.conf import settings

from apps.common.exceptions import api_exception_handler
from config import urls


@pytest.mark.django_db
def test_strict_csp_is_added_to_backend_responses(client):
    response = client.get('/health/')

    policy = response['Content-Security-Policy']
    assert "default-src 'self'" in policy
    assert "object-src 'none'" in policy
    assert "frame-ancestors 'none'" in policy
    assert "worker-src 'self' blob:" in policy
    assert "script-src 'self'" in policy
    assert "style-src-elem 'self'" in policy
    assert "style-src-attr 'unsafe-inline'" in policy
    assert "script-src 'self' 'unsafe-inline'" not in policy
    assert "style-src-elem 'self' 'unsafe-inline'" not in policy


@pytest.mark.django_db
def test_docs_paths_get_relaxed_csp(client):
    response = client.get('/api/docs/')

    assert response.status_code in (200, 302)
    assert "'unsafe-inline'" in response['Content-Security-Policy']


def test_unhandled_exception_returns_generic_500_without_details():
    response = api_exception_handler(RuntimeError('SECRET internal detail'), {})

    assert response.status_code == 500
    assert response.data['error']['code'] == 'server_error'
    assert 'SECRET' not in str(response.data)


def test_production_urls_do_not_expose_admin_or_docs():
    original_production = settings.IS_PRODUCTION
    original_admin = os.environ.get('DJANGO_ENABLE_ADMIN')
    original_docs = os.environ.get('DJANGO_ENABLE_API_DOCS')
    try:
        settings.IS_PRODUCTION = True
        os.environ.pop('DJANGO_ENABLE_ADMIN', None)
        os.environ.pop('DJANGO_ENABLE_API_DOCS', None)
        module = importlib.reload(urls)
        paths = [str(pattern.pattern) for pattern in module.urlpatterns]
        assert 'admin/' not in paths
        assert 'api/schema/' not in paths
        assert 'api/docs/' not in paths
        assert 'api/redoc/' not in paths
    finally:
        settings.IS_PRODUCTION = original_production
        if original_admin is None:
            os.environ.pop('DJANGO_ENABLE_ADMIN', None)
        else:
            os.environ['DJANGO_ENABLE_ADMIN'] = original_admin
        if original_docs is None:
            os.environ.pop('DJANGO_ENABLE_API_DOCS', None)
        else:
            os.environ['DJANGO_ENABLE_API_DOCS'] = original_docs
        importlib.reload(urls)


def test_nginx_template_blocks_admin_and_static_admin():
    template = (
        Path(__file__).resolve().parents[2]
        / 'infrastructure'
        / 'nginx'
        / 'production.conf.template'
    )
    text = template.read_text(encoding='utf-8')

    admin_block = text.split('location ^~ /admin/ {', 1)[1].split('}', 1)[0]
    static_admin_block = text.split('location ^~ /static/admin/ {', 1)[1].split('}', 1)[0]
    assert 'return 404;' in admin_block
    assert 'return 404;' in static_admin_block
    assert 'proxy_pass' not in admin_block
    assert 'proxy_pass' not in static_admin_block
    assert 'add_header Content-Security-Policy' in text
    assert "style-src-attr 'unsafe-inline'" in text
