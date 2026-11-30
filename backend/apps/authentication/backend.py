import jwt
from django.conf import settings
from rest_framework import authentication, exceptions
from database.models import UserDocument

class MongoUserWrapper:
    """Wrapper to make MongoEngine UserDocument behave like a standard Django user object"""
    def __init__(self, doc: UserDocument):
        self._doc = doc
        self.id = str(doc.id)
        self.pk = str(doc.id)
        self.email = doc.email
        self.full_name = doc.full_name
        self.role = doc.role
        self.is_active = doc.is_active

    @property
    def is_authenticated(self):
        return True

    @property
    def is_anonymous(self):
        return False

    def __getattr__(self, name):
        return getattr(self._doc, name)

class MongoJWTAuthentication(authentication.BaseAuthentication):
    def authenticate(self, request):
        auth_header = authentication.get_authorization_header(request).split()

        if not auth_header or auth_header[0].lower() != b'bearer':
            return None

        if len(auth_header) == 1:
            raise exceptions.AuthenticationFailed('Invalid token header. No credentials provided.')
        elif len(auth_header) > 2:
            raise exceptions.AuthenticationFailed('Invalid token header. Token string should not contain spaces.')

        try:
            token = auth_header[1].decode('utf-8')
        except UnicodeError:
            raise exceptions.AuthenticationFailed('Invalid token header. Token string contains invalid characters.')

        try:
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=['HS256'])
        except jwt.ExpiredSignatureError:
            raise exceptions.AuthenticationFailed('Access token has expired.')
        except jwt.InvalidTokenError:
            raise exceptions.AuthenticationFailed('Invalid token.')

        user_id = payload.get('user_id')
        if not user_id:
            raise exceptions.AuthenticationFailed('Token payload missing user_id.')

        try:
            user_doc = UserDocument.objects(id=user_id).first()
        except Exception:
            user_doc = None

        if not user_doc or not user_doc.is_active:
            raise exceptions.AuthenticationFailed('User not found or account deactivated.')

        return (MongoUserWrapper(user_doc), token)
