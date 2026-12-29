import uuid
from django.conf import settings
from django.db import models


class StudentProfile(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="student_profile",
    )
    profile_image = models.URLField(max_length=500, blank=True)
    learning_preferences = models.JSONField(default=dict, blank=True)
    profile_info = models.JSONField(default=dict, blank=True)
    cohort_name = models.CharField(max_length=120, blank=True)
    onboarding_completed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "students_studentprofile"
        indexes = [
            models.Index(fields=["cohort_name"], name="idx_student_cohort"),
        ]

    def __str__(self) -> str:
        return f"StudentProfile({self.user.email})"


class PracticeBrand(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.OneToOneField(
        StudentProfile,
        on_delete=models.CASCADE,
        related_name="practice_brand",
    )
    brand_name = models.CharField(max_length=200)
    category = models.CharField(max_length=120, blank=True)
    location = models.CharField(max_length=200, blank=True)
    price_range = models.CharField(max_length=120, blank=True)
    persona_json = models.JSONField(default=dict, blank=True)
    positioning_statement = models.TextField(blank=True)
    smart_objective = models.TextField(blank=True)
    kpis_json = models.JSONField(default=list, blank=True)
    channels_json = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "students_practicebrand"

    def __str__(self) -> str:
        return f"{self.brand_name} ({self.student.user.email})"


class Achievement(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(
        StudentProfile,
        on_delete=models.CASCADE,
        related_name="achievements",
    )
    code = models.CharField(max_length=80)
    title = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    awarded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "students_achievement"
        constraints = [
            models.UniqueConstraint(fields=["student", "code"], name="uq_student_achievement_code"),
        ]

    def __str__(self) -> str:
        return f"{self.code} - {self.student.user.email}"
