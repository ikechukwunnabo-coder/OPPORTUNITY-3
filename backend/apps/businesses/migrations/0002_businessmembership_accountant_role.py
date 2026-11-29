from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ('businesses', '0001_initial'),
    ]

    operations = [
        migrations.AlterField(
            model_name='businessmembership',
            name='role',
            field=models.CharField(
                choices=[
                    ('owner', 'Owner'),
                    ('admin', 'Admin'),
                    ('manager', 'Manager'),
                    ('cashier', 'Cashier'),
                    ('accountant', 'Accountant'),
                    ('viewer', 'Viewer'),
                ],
                default='viewer',
                max_length=20,
            ),
        ),
    ]
