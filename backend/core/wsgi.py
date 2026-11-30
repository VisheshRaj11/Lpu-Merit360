import os
from django.core.wsgi import get_wsgi_application
from database.connection import init_mongo_connection

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
init_mongo_connection()

application = get_wsgi_application()
