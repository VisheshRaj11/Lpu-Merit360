import os
import socket
import logging
from urllib.parse import urlparse
import mongoengine
import mongomock
from django.conf import settings

logger = logging.getLogger(__name__)

_CONNECTED = False
_IS_MOCK = False

def is_port_open(host='127.0.0.1', port=27017, timeout=0.4):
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

    # Detect if URI is a cloud / remote MongoDB string (Atlas, Render, or external host)
    is_remote = (
        db_uri.startswith('mongodb+srv://')
        or ('localhost' not in db_uri and '127.0.0.1' not in db_uri)
    )

    if is_remote:
        try:
            logger.info("Connecting to remote MongoDB Atlas cluster...")
            mongoengine.connect(
                db=db_name,
                host=db_uri,
                alias='default',
                serverSelectionTimeoutMS=5000,
            )
            _CONNECTED = True
            _IS_MOCK = False
            logger.info("Successfully connected to remote MongoDB Atlas.")
            return False
        except Exception as e:
            logger.error(f"Remote MongoDB connection failed: {e}. Falling back to MongoMock.")

    # Local host check on port 27017
    live_available = is_port_open('127.0.0.1', 27017)

    if live_available:
        try:
            logger.info(f"Connecting to local MongoDB at {db_uri}...")
            mongoengine.connect(
                db=db_name,
                host=db_uri,
                alias='default',
                serverSelectionTimeoutMS=1000,
            )
            _CONNECTED = True
            _IS_MOCK = False
            logger.info("Connected to local MongoDB server.")
            return False
        except Exception as e:
            logger.warning(f"Local MongoDB connection error: {e}. Switching to MongoMock.")

    # High-fidelity in-memory MongoMock for fallback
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
    logger.info("MongoMock in-memory database initialized for fallback.")
    return True

def is_mock_database():
    global _IS_MOCK
    return _IS_MOCK
