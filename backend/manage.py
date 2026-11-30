#!/usr/bin/env python
import os
import sys

def main():
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
    try:
        from django.core.management import execute_from_command_line
    except ImportError as exc:
        raise ImportError(
            "Couldn't import Django. Are you sure it's installed and "
            "available on your PYTHONPATH environment variable? Did you "
            "forget to activate a virtual environment?"
        ) from exc

    # Initialize MongoDB connection
    try:
        from database.connection import init_mongo_connection
        init_mongo_connection()
    except Exception as e:
        print(f"Warning: Mongo init warning: {e}")

    execute_from_command_line(sys.argv)

if __name__ == '__main__':
    main()
