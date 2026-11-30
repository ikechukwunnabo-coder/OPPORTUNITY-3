from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("businesses", "0003_seed_subscription_plans"),
    ]

    operations = [
        migrations.AddField(
            model_name="businesssettings",
            name="brand_accent_color",
            field=models.CharField(default="#C9A45C", max_length=7),
        ),
        migrations.AddField(
            model_name="businesssettings",
            name="brand_primary_color",
            field=models.CharField(default="#142B4A", max_length=7),
        ),
    ]
