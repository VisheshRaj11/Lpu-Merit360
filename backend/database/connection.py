import os
import socket
import logging
import mongoengine
import mongomock
from django.conf import settings

logger = logging.getLogger(__name__)

_CONNECTED = False
_IS_MOCK = False

def is_port_open(host='127.0.0.1', port=27017, timeout=0.3):
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
        s.settimeout(timeout)
        result = s.connect_ex((host, port))
        s.close()
        return result == 0
    except Exception:
        return False

def init_mongo_connection():
    global _CONNECTED, _IS_MOCK
    if _CONNECTED:
        return _IS_MOCK

    db_name = getattr(settings, 'MONGODB_NAME', 'merit360')
    db_uri = getattr(settings, 'MONGODB_URI', 'mongodb://localhost:27017/merit360')

    # Instant socket check on port 27017
    live_available = is_port_open('127.0.0.1', 27017)

    if live_available:
        try:
            logger.info(f"Connecting to live MongoDB at {db_uri}...")
            mongoengine.connect(
                db=db_name,
                host=db_uri,
                alias='default',
                serverSelectionTimeoutMS=1000,
            )
            _CONNECTED = True
            _IS_MOCK = False
            logger.info("Connected to live MongoDB server.")
            return False
        except Exception as e:
            logger.warning(f"Live MongoDB error: {e}. Switching to MongoMock.")

    # High-fidelity in-memory MongoMock
    try:
        mongoengine.disconnect(alias='default')
    except Exception:
        pass

    mongoengine.connect(
        db=db_name,
        host='mongodb://localhost',
        mongo_client_class=mongomock.MongoClient,
        alias='default',
    )
    _CONNECTED = True
    _IS_MOCK = True
    logger.info("MongoMock database initialized successfully for standalone development.")
    return True

def is_mock_database():
    global _IS_MOCK
    return _IS_MOCK
