from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from apps.students.models import StudentProfile

User = get_user_model()


class UserSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "email", "first_name", "last_name", "role", "is_active", "date_joined"]
        read_only_fields = fields


class StudentProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = StudentProfile
        fields = [
            "id",
            "profile_image",
            "learning_preferences",
            "profile_info",
            "cohort_name",
            "onboarding_completed",
        ]
        read_only_fields = ["id", "cohort_name"]


class RegisterSerializer(serializers.Serializer):
    full_name = serializers.CharField(max_length=255, min_length=2)
    email = serializers.EmailField(max_length=255)
    password = serializers.CharField(write_only=True, style={"input_type": "password"})
    password_confirm = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate_email(self, value: str) -> str:
        normalized = User.objects.normalize_email(value).strip().lower()
        if User.objects.filter(email__iexact=normalized).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return normalized

    def validate(self, attrs: dict) -> dict:
        if attrs["password"] != attrs["password_confirm"]:
            raise serializers.ValidationError({"password_confirm": ["Passwords do not match."]})
        validate_password(attrs["password"])
        return attrs


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField(max_length=255)
    password = serializers.CharField(write_only=True, style={"input_type": "password"})


class LogoutSerializer(serializers.Serializer):
    refresh = serializers.CharField()


class ProfileUpdateSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=False)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    profile_image = serializers.URLField(max_length=500, required=False, allow_blank=True)
    learning_preferences = serializers.JSONField(required=False)
    profile_info = serializers.JSONField(required=False)
    onboarding_completed = serializers.BooleanField(required=False)

    def validate(self, attrs: dict) -> dict:
        forbidden = {"role", "is_staff", "is_superuser", "is_active"}
        attempted = forbidden.intersection(self.initial_data.keys())
        if attempted:
            raise serializers.ValidationError(
                {field: ["You do not have permission to modify this field."] for field in sorted(attempted)}
            )
        return attrs


class ChangePasswordSerializer(serializers.Serializer):
    current_password = serializers.CharField(write_only=True)
    new_password = serializers.CharField(write_only=True)
    new_password_confirm = serializers.CharField(write_only=True)

    def validate(self, attrs: dict) -> dict:
        if attrs["new_password"] != attrs["new_password_confirm"]:
            raise serializers.ValidationError({"new_password_confirm": ["New passwords do not match."]})
        return attrs
