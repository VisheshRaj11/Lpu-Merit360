import datetime
import jwt
from django.conf import settings
from django.contrib.auth.hashers import make_password, check_password
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated

from database.models import UserDocument, StudentProfileDocument, ApplicationDocument, AuditLogRecord

def generate_tokens_for_user(user_doc):
    access_expiry = datetime.datetime.utcnow() + datetime.timedelta(
        minutes=int(getattr(settings, 'JWT_ACCESS_EXPIRATION_MINUTES', 180))
    )
    refresh_expiry = datetime.datetime.utcnow() + datetime.timedelta(
        days=int(getattr(settings, 'JWT_REFRESH_EXPIRATION_DAYS', 7))
    )

    access_payload = {
        'user_id': str(user_doc.id),
        'email': user_doc.email,
        'role': user_doc.role,
        'type': 'access',
        'exp': access_expiry,
    }

    refresh_payload = {
        'user_id': str(user_doc.id),
        'type': 'refresh',
        'exp': refresh_expiry,
    }

    access_token = jwt.encode(access_payload, settings.SECRET_KEY, algorithm='HS256')
    refresh_token = jwt.encode(refresh_payload, settings.SECRET_KEY, algorithm='HS256')

    return access_token, refresh_token

class RegisterView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data
        email = data.get('email', '').strip().lower()
        password = data.get('password', '')
        full_name = data.get('full_name', '').strip()
        role = data.get('role', 'STUDENT').upper()
        phone = data.get('phone', '').strip()

        if not email or not password or not full_name:
            return Response(
                {'detail': 'Email, password, and full name are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        if role not in ['STUDENT', 'OFFICER', 'ADMIN']:
            role = 'STUDENT'

        # Check existing user
        if UserDocument.objects(email=email).first():
            return Response(
                {'detail': 'A user with this email address already exists.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        hashed_password = make_password(password)
        user = UserDocument(
            email=email,
            password=hashed_password,
            full_name=full_name,
            phone=phone,
            role=role,
            is_active=True,
        )
        user.save()

        # If student, create profile and starter application
        if role == 'STUDENT':
            profile = StudentProfileDocument(
                user_id=str(user.id),
                dob='2005-06-15',
                gender='MALE',
                aadhaar_masked='•••• •••• 9842',
                category='GENERAL',
                family_income=550000.0,
                state='Punjab',
                city='Jalandhar',
                consent_given=True,
            )
            profile.save()

            app_num = f"LPU-2026-{str(user.id)[-4:].upper()}"
            application = ApplicationDocument(
                user_id=str(user.id),
                application_number=app_num,
                program='B.Tech Computer Science and Engineering',
                entrance_exam_name='LPUNEST',
                entrance_score=85.0,
                entrance_rank=1150,
                class_10_percentage=89.0,
                class_12_percentage=91.5,
                sports_tier='NONE',
                defense_category=False,
                orphan_or_single_girl=False,
                status='SUBMITTED',
            )
            application.save()

        # Log audit record
        AuditLogRecord(
            actor_id=str(user.id),
            actor_role=user.role,
            actor_name=user.full_name,
            action='USER_REGISTER',
            target_type='USER',
            target_id=str(user.id),
            details={'email': email, 'role': role},
        ).save()

        access_token, refresh_token = generate_tokens_for_user(user)

        return Response({
            'message': 'User registered successfully',
            'access': access_token,
            'refresh': refresh_token,
            'user': user.to_dict(),
        }, status=status.HTTP_201_CREATED)

class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get('email', '').strip().lower()
        password = request.data.get('password', '')

        if not email or not password:
            return Response(
                {'detail': 'Email and password are required.'},
                status=status.HTTP_400_BAD_REQUEST
            )

        user = UserDocument.objects(email=email).first()
        if not user or not check_password(password, user.password):
            return Response(
                {'detail': 'Invalid email or password.'},
                status=status.HTTP_401_UNAUTHORIZED
            )

        if not user.is_active:
            return Response(
                {'detail': 'Your account has been deactivated. Contact administration.'},
                status=status.HTTP_403_FORBIDDEN
            )

        access_token, refresh_token = generate_tokens_for_user(user)

        # Audit log
        AuditLogRecord(
            actor_id=str(user.id),
            actor_role=user.role,
            actor_name=user.full_name,
            action='USER_LOGIN',
            target_type='USER',
            target_id=str(user.id),
            details={'email': email},
        ).save()

        return Response({
            'message': 'Login successful',
            'access': access_token,
            'refresh': refresh_token,
            'user': user.to_dict(),
        })

class TokenRefreshView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        refresh_token = request.data.get('refresh', '')
        if not refresh_token:
            return Response({'detail': 'Refresh token is required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            payload = jwt.decode(refresh_token, settings.SECRET_KEY, algorithms=['HS256'])
            if payload.get('type') != 'refresh':
                return Response({'detail': 'Invalid token type.'}, status=status.HTTP_400_BAD_REQUEST)

            user_id = payload.get('user_id')
            user = UserDocument.objects(id=user_id).first()
            if not user or not user.is_active:
                return Response({'detail': 'User not found or inactive.'}, status=status.HTTP_401_UNAUTHORIZED)

            access_token, _ = generate_tokens_for_user(user)
            return Response({'access': access_token})
        except jwt.ExpiredSignatureError:
            return Response({'detail': 'Refresh token has expired.'}, status=status.HTTP_401_UNAUTHORIZED)
        except Exception:
            return Response({'detail': 'Invalid refresh token.'}, status=status.HTTP_400_BAD_REQUEST)

class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = UserDocument.objects(id=request.user.id).first()
        if not user:
            return Response({'detail': 'User not found.'}, status=status.HTTP_404_NOT_FOUND)

        data = user.to_dict()
        if user.role == 'STUDENT':
            profile = StudentProfileDocument.objects(user_id=str(user.id)).first()
            if profile:
                data['profile'] = profile.to_dict()
        return Response(data)
