import pytest
import os
import sys

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if BASE_DIR not in sys.path:
    sys.path.insert(0, BASE_DIR)

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
import django
django.setup()

from apps.authentication.permissions import IsStudent, IsOfficer, IsAdmin

class MockUser:
    def __init__(self, role, is_authenticated=True):
        self.role = role
        self.is_authenticated = is_authenticated

class MockRequest:
    def __init__(self, user):
        self.user = user

def test_role_permissions():
    student_req = MockRequest(MockUser('STUDENT'))
    officer_req = MockRequest(MockUser('OFFICER'))
    admin_req = MockRequest(MockUser('ADMIN'))
    anon_req = MockRequest(None)

    # Student permission
    assert IsStudent().has_permission(student_req, None) is True
    assert IsStudent().has_permission(officer_req, None) is False
    assert IsStudent().has_permission(anon_req, None) is False

    # Officer permission (Officer and Admin can review)
    assert IsOfficer().has_permission(officer_req, None) is True
    assert IsOfficer().has_permission(admin_req, None) is True
    assert IsOfficer().has_permission(student_req, None) is False

    # Admin permission
    assert IsAdmin().has_permission(admin_req, None) is True
    assert IsAdmin().has_permission(officer_req, None) is False
    assert IsAdmin().has_permission(student_req, None) is False
