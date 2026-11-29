from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('accounts', '0002_user_level'),
    ]

    operations = [
        # Les comptes déjà existants sont considérés comme validés (default=True
        # appliqué une seule fois) ; les nouveaux comptes seront « en attente ».
        migrations.AddField(
            model_name='user',
            name='is_validated',
            field=models.BooleanField(
                default=True,
                help_text="Compte étudiant validé par l'enseignante.",
            ),
            preserve_default=False,
        ),
        migrations.AlterField(
            model_name='user',
            name='is_validated',
            field=models.BooleanField(
                default=False,
                help_text="Compte étudiant validé par l'enseignante.",
            ),
        ),
    ]