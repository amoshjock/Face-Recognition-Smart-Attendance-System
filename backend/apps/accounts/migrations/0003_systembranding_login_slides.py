from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0002_systembranding_user_profile_picture'),
    ]

    operations = [
        migrations.AddField(
            model_name='systembranding',
            name='login_bg_slide_1',
            field=models.TextField(blank=True, help_text='Login background slide 1 (base64 JPEG)', null=True),
        ),
        migrations.AddField(
            model_name='systembranding',
            name='login_bg_slide_2',
            field=models.TextField(blank=True, help_text='Login background slide 2 (base64 JPEG)', null=True),
        ),
        migrations.AddField(
            model_name='systembranding',
            name='login_bg_slide_3',
            field=models.TextField(blank=True, help_text='Login background slide 3 (base64 JPEG)', null=True),
        ),
    ]
