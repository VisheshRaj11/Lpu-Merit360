import os
from django.core.asgi import get_asgi_application
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.auth import AuthMiddlewareStack
from database.connection import init_mongo_connection

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
init_mongo_connection()

django_asgi_app = get_asgi_application()

application = ProtocolTypeRouter({
    "http": django_asgi_app,
    # WebSocket routes can be added if needed; we have polling fallback ensuring 100% reliable updates
})
