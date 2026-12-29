from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from rest_framework.exceptions import AuthenticationFailed, ValidationError
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from apps.administration.models import AuditLog
from apps.progress.services import ProgressionService
from apps.students.models import StudentProfile

User = get_user_model()


class AuthService:
    @staticmethod
    @transaction.atomic
    def register_student(*, full_name: str, email: str, password: str) -> dict:
        normalized_email = User.objects.normalize_email(email).strip().lower()
        if User.objects.filter(email__iexact=normalized_email).exists():
            raise ValidationError({"email": ["An account with this email already exists."]})

        parts = full_name.strip().split(None, 1)
        first_name = parts[0] if parts else ""
        last_name = parts[1] if len(parts) > 1 else ""

        user = User.objects.create_user(
            email=normalized_email,
            password=password,
            first_name=first_name,
            last_name=last_name,
            role=User.Role.STUDENT,
        )
        profile = StudentProfile.objects.create(user=user, onboarding_completed=False)
        ProgressionService.initialize_student_enrollment(profile)
        AuditLog.objects.create(
            actor=user,
            action="STUDENT_REGISTERED",
            target_model="User",
            target_id=str(user.id),
        )

        refresh = RefreshToken.for_user(user)
        return {
            "user": user,
            "profile": profile,
            "tokens": {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
        }

    @staticmethod
    def login_student(*, email: str, password: str) -> dict:
        normalized_email = User.objects.normalize_email(email).strip().lower()
        user = authenticate(email=normalized_email, password=password)
        if user is None or not user.is_active:
            raise AuthenticationFailed("Invalid email or password.")

        profile, _ = StudentProfile.objects.get_or_create(user=user)
        refresh = RefreshToken.for_user(user)
        return {
            "user": user,
            "profile": profile,
            "tokens": {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
            },
        }

    @staticmethod
    def logout_student(*, refresh_token: str) -> None:
        if not refresh_token:
            raise ValidationError({"refresh": ["Refresh token is required."]})
        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
        except TokenError as exc:
            raise ValidationError({"refresh": ["Invalid or expired refresh token."]}) from exc

    @staticmethod
    @transaction.atomic
    def update_student_profile(*, user, data: dict) -> tuple:
        if "first_name" in data:
            user.first_name = data["first_name"].strip()
        if "last_name" in data:
            user.last_name = data["last_name"].strip()
        user.save(update_fields=["first_name", "last_name"])

        profile, _ = StudentProfile.objects.get_or_create(user=user)
        if "profile_image" in data:
            profile.profile_image = data["profile_image"]
        if "learning_preferences" in data:
            profile.learning_preferences = data["learning_preferences"]
        if "profile_info" in data:
            profile.profile_info = data["profile_info"]
        if "onboarding_completed" in data:
            profile.onboarding_completed = bool(data["onboarding_completed"])
        profile.save()
        return user, profile

    @staticmethod
    def change_password(*, user, current_password: str, new_password: str) -> None:
        if not user.check_password(current_password):
            raise ValidationError({"current_password": ["Current password is incorrect."]})
        validate_password(new_password, user=user)
        user.set_password(new_password)
        user.save(update_fields=["password"])
        AuditLog.objects.create(
            actor=user,
            action="PASSWORD_CHANGED",
            target_model="User",
            target_id=str(user.id),
        )
