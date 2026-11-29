from django.db.models.signals import post_save
from django.dispatch import receiver

from academics.models import Enrollment

from .models import Result


@receiver(post_save, sender=Enrollment, dispatch_uid="create_result_for_enrollment")
def create_result_for_enrollment(sender, instance, created, **kwargs):
    if created:
        Result.objects.get_or_create(enrollment=instance)