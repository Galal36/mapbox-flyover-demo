import os
from django.core.wsgi import get_wsgi_application
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'mapbox_flyover.settings')
application = get_wsgi_application()
