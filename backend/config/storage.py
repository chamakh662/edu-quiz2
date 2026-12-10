import cloudinary
import cloudinary.uploader
import cloudinary.utils
import requests
from django.core.files.base import ContentFile
from django.core.files.storage import Storage
from django.utils.deconstruct import deconstructible


@deconstructible
class RawCloudinaryStorage(Storage):
    def _save(self, name, content):
        content.seek(0)
        result = cloudinary.uploader.upload(
            content,
            resource_type='raw',
            public_id=name,
            overwrite=True,
        )
        return result['public_id']

    def _open(self, name, mode='rb'):
        r = requests.get(self.url(name), timeout=30)
        r.raise_for_status()
        return ContentFile(r.content, name=name)

    def url(self, name):
        return cloudinary.utils.cloudinary_url(
            name, resource_type='raw', secure=True
        )[0]

    def exists(self, name):
        return False

    def delete(self, name):
        try:
            cloudinary.uploader.destroy(name, resource_type='raw')
        except Exception:
            pass

    def size(self, name):
        return 0