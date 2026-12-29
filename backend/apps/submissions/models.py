import uuid
from django.conf import settings
from django.core.validators import MinValueValidator
from django.db import models


class StudentSubmission(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        SUBMITTED = "submitted", "Submitted"
        NEEDS_REVISION = "needs_revision", "Needs Revision"
        APPROVED = "approved", "Approved"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module_progress = models.ForeignKey(
        "progress.StudentModuleProgress",
        on_delete=models.CASCADE,
        related_name="submissions",
    )
    deliverable = models.ForeignKey(
        "curriculum.Deliverable",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="submissions",
    )
    submission_type = models.CharField(max_length=60, default="deliverable")
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    payload_json = models.JSONField(default=dict, blank=True)
    version = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    submitted_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "submissions_studentsubmission"
        constraints = [
            models.UniqueConstraint(
                fields=["module_progress", "version"],
                name="uq_submission_modprog_version",
            ),
        ]
        indexes = [
            models.Index(fields=["module_progress", "status"], name="idx_sub_mod_status"),
        ]


class SubmissionAttachment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    submission = models.ForeignKey(
        StudentSubmission,
        on_delete=models.CASCADE,
        related_name="attachments",
    )
    file_name = models.CharField(max_length=255)
    file_url = models.URLField(max_length=1000)
    mime_type = models.CharField(max_length=120, blank=True)
    file_size_bytes = models.PositiveBigIntegerField(default=0)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "submissions_submissionattachment"


class SubmissionFeedback(models.Model):
    class Source(models.TextChoices):
        SYSTEM = "system", "Automated Validator"
        AI_ADVISOR = "ai_advisor", "AI Advisor"
        INSTRUCTOR = "instructor", "Instructor"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    submission = models.ForeignKey(
        StudentSubmission,
        on_delete=models.CASCADE,
        related_name="feedback_entries",
    )
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="given_submission_feedback",
    )
    source = models.CharField(max_length=20, choices=Source.choices, default=Source.SYSTEM)
    feedback_text = models.TextField()
    criterion_scores_json = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "submissions_submissionfeedback"


class CapstoneSubmission(models.Model):
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        SUBMITTED = "submitted", "Submitted"
        APPROVED = "approved", "Approved"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    enrollment = models.OneToOneField(
        "progress.CourseEnrollment",
        on_delete=models.CASCADE,
        related_name="capstone",
    )
    assembled_dossier_json = models.JSONField(default=dict, blank=True)
    demo_video_url = models.URLField(max_length=1000, blank=True)
    presentation_deck_url = models.URLField(max_length=1000, blank=True)
    portfolio_slug = models.SlugField(unique=True, max_length=150)
    is_published = models.BooleanField(default=False)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    submitted_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "submissions_capstonesubmission"
