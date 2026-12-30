import uuid
from django.core.validators import MinValueValidator
from django.db import models


class StudentActivityAttempt(models.Model):
    class Status(models.TextChoices):
        NOT_STARTED = "not_started", "Not started"
        IN_PROGRESS = "in_progress", "In progress"
        COMPLETED = "completed", "Completed"
        NEEDS_REVISION = "needs_revision", "Needs revision"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module_progress = models.ForeignKey(
        "progress.StudentModuleProgress",
        on_delete=models.CASCADE,
        related_name="activity_attempts",
    )
    activity = models.ForeignKey(
        "curriculum.LearningActivity",
        on_delete=models.CASCADE,
        related_name="student_attempts",
    )
    attempt_number = models.PositiveIntegerField(default=1, validators=[MinValueValidator(1)])
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.IN_PROGRESS)
    response_json = models.JSONField(default=dict, blank=True)
    score = models.DecimalField(max_digits=5, decimal_places=2, null=True, blank=True)
    passed = models.BooleanField(default=False)
    feedback_json = models.JSONField(default=dict, blank=True)
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "learning_studentactivityattempt"
        ordering = ["attempt_number"]
        constraints = [
            models.UniqueConstraint(
                fields=["module_progress", "activity", "attempt_number"],
                name="uq_activity_attempt_num",
            ),
        ]
        indexes = [
            models.Index(fields=["module_progress", "activity"], name="idx_act_modprog_act"),
        ]
