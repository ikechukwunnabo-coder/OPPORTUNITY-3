import pytest
from django.urls import include, path
from rest_framework import status

from apps.expenses.models import Expense, ExpenseCategory

urlpatterns = [
    path('api/expenses/', include('apps.expenses.urls')),
]

pytestmark = [pytest.mark.django_db, pytest.mark.urls(__name__)]


@pytest.fixture
def category(business):
    return ExpenseCategory.objects.create(
        business=business,
        name='Transport',
        description='Fuel and movement',
    )


@pytest.fixture
def expense_payload(business, category):
    return {
        'business': str(business.id),
        'category': str(category.id),
        'description': 'Diesel delivery',
        'amount': '5500.00',
        'currency': 'NGN',
        'expense_date': '2026-01-15T10:00:00Z',
        'payment_method': 'cash',
        'reference': 'EXP-1001',
    }


def test_category_crud(auth_client, business):
    created = auth_client.post(
        '/api/expenses/categories/',
        {'business': str(business.id), 'name': 'Utilities', 'description': 'Electricity'},
        format='json',
    )

    assert created.status_code == status.HTTP_201_CREATED
    category_id = created.json()['id']
    assert created.json()['business'] == str(business.id)
    assert created.json()['name'] == 'Utilities'

    listed = auth_client.get('/api/expenses/categories/')
    assert listed.status_code == status.HTTP_200_OK
    assert [item['name'] for item in listed.json()['results']] == ['Utilities']

    detail_url = f'/api/expenses/categories/{category_id}/'
    assert auth_client.get(detail_url).json()['description'] == 'Electricity'

    updated = auth_client.patch(detail_url, {'description': 'Power'}, format='json')
    assert updated.status_code == status.HTTP_200_OK
    assert updated.json()['description'] == 'Power'

    deleted = auth_client.delete(detail_url)
    assert deleted.status_code == status.HTTP_204_NO_CONTENT
    assert auth_client.get(detail_url).status_code == status.HTTP_404_NOT_FOUND
    assert ExpenseCategory.objects.get(id=category_id).is_deleted is True


def test_expense_crud_search_and_date_filters(auth_client, user, expense_payload):
    created = auth_client.post('/api/expenses/expenses/', expense_payload, format='json')

    assert created.status_code == status.HTTP_201_CREATED
    data = created.json()
    expense_id = data['id']
    assert data['amount'] == '5500.00'
    assert data['reference'] == 'EXP-1001'
    assert data['recorded_by'] == str(user.id)

    second = dict(expense_payload)
    second['description'] = 'Office rent'
    second['reference'] = 'EXP-2002'
    second['amount'] = '20000.00'
    second['expense_date'] = '2026-02-10T10:00:00Z'
    second_created = auth_client.post('/api/expenses/expenses/', second, format='json')
    assert second_created.status_code == status.HTTP_201_CREATED

    searched = auth_client.get('/api/expenses/expenses/?search=EXP-1001')
    assert searched.status_code == status.HTTP_200_OK
    assert [item['reference'] for item in searched.json()['results']] == ['EXP-1001']

    filtered = auth_client.get(
        '/api/expenses/expenses/?date_from=2026-01-01&date_to=2026-01-31'
    )
    assert filtered.status_code == status.HTTP_200_OK
    assert [item['reference'] for item in filtered.json()['results']] == ['EXP-1001']

    outside = auth_client.get('/api/expenses/expenses/?date_from=2026-03-01')
    assert outside.status_code == status.HTTP_200_OK
    assert outside.json()['results'] == []

    detail_url = f'/api/expenses/expenses/{expense_id}/'
    updated = auth_client.patch(detail_url, {'amount': '6000.00'}, format='json')
    assert updated.status_code == status.HTTP_200_OK
    assert updated.json()['amount'] == '6000.00'

    deleted = auth_client.delete(detail_url)
    assert deleted.status_code == status.HTTP_204_NO_CONTENT
    assert auth_client.get(detail_url).status_code == status.HTTP_404_NOT_FOUND
    assert Expense.objects.get(id=expense_id).is_deleted is True


def test_expense_validation(auth_client, business, other_business, expense_payload):
    invalid_amount = dict(expense_payload)
    invalid_amount['amount'] = '0'
    assert (
        auth_client.post('/api/expenses/expenses/', invalid_amount, format='json').status_code
        == status.HTTP_400_BAD_REQUEST
    )

    foreign_category = ExpenseCategory.objects.create(
        business=other_business,
        name='Foreign transport',
    )
    foreign_payload = dict(expense_payload)
    foreign_payload['category'] = str(foreign_category.id)
    assert (
        auth_client.post('/api/expenses/expenses/', foreign_payload, format='json').status_code
        == status.HTTP_400_BAD_REQUEST
    )

    invalid_date = auth_client.get('/api/expenses/expenses/?date_from=not-a-date')
    assert invalid_date.status_code == status.HTTP_400_BAD_REQUEST


def test_cross_business_denial(
    auth_client,
    other_auth_client,
    business,
    other_business,
    category,
    expense_payload,
):
    created = auth_client.post('/api/expenses/expenses/', expense_payload, format='json')
    assert created.status_code == status.HTTP_201_CREATED
    expense_id = created.json()['id']

    assert (
        auth_client.get(f'/api/expenses/categories/?business={other_business.id}').status_code
        == status.HTTP_403_FORBIDDEN
    )
    assert (
        auth_client.get(f'/api/expenses/expenses/?business={other_business.id}').status_code
        == status.HTTP_403_FORBIDDEN
    )
    assert (
        other_auth_client.get(f'/api/expenses/categories/{category.id}/').status_code
        == status.HTTP_404_NOT_FOUND
    )
    assert (
        other_auth_client.get(f'/api/expenses/expenses/{expense_id}/').status_code
        == status.HTTP_404_NOT_FOUND
    )
    assert other_auth_client.get('/api/expenses/expenses/').json()['results'] == []

    foreign_category = {
        'business': str(business.id),
        'name': 'Not allowed',
    }
    assert (
        other_auth_client.post(
            '/api/expenses/categories/',
            foreign_category,
            format='json',
        ).status_code
        == status.HTTP_403_FORBIDDEN
    )

    foreign_expense = dict(expense_payload)
    foreign_expense['business'] = str(business.id)
    assert (
        other_auth_client.post(
            '/api/expenses/expenses/',
            foreign_expense,
            format='json',
        ).status_code
        == status.HTTP_403_FORBIDDEN
    )
