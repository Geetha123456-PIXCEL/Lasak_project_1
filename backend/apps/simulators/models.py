import uuid
from django.core.validators import MinValueValidator
from django.db import models


class SimulatorConfiguration(models.Model):
    class SimulatorType(models.TextChoices):
        LANDING_PAGE = "landing_page", "Landing Page & CRO"
        SEO_SERP = "seo_serp", "SEO & SERP"
        CONTENT_CALENDAR = "content_calendar", "Content Calendar"
        SOCIAL_CALENDAR = "social_calendar", "Social Media Calendar"
        GOOGLE_ADS = "google_ads", "Google Ads"
        META_ADS = "meta_ads", "Meta Ads"
        EMAIL_WHATSAPP = "email_whatsapp", "Email & WhatsApp"
        GA4_SANDBOX = "ga4_sandbox", "GA4 Analytics Sandbox"
        CRM_LEAD = "crm_lead", "CRM & Lead Scoring"
        SECURITY_LAB = "security_lab", "AI Agent Security Lab"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module = models.OneToOneField(
        "curriculum.Module",
        on_delete=models.CASCADE,
        related_name="simulator_config",
    )
    simulator_type = models.CharField(max_length=40, choices=SimulatorType.choices)
    title = models.CharField(max_length=255)
    rules_json = models.JSONField(default=dict, blank=True)
    defaults_json = models.JSONField(default=dict, blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "simulators_simulatorconfiguration"

    def __str__(self) -> str:
        return f"{self.simulator_type} (M{self.module.number:02d})"


class SimulatorSession(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        COMPLETED = "completed", "Completed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module_progress = models.ForeignKey(
        "progress.StudentModuleProgress",
        on_delete=models.CASCADE,
        related_name="simulator_sessions",
    )
    configuration = models.ForeignKey(
        SimulatorConfiguration,
        on_delete=models.PROTECT,
        related_name="sessions",
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    input_state_json = models.JSONField(default=dict, blank=True)
    started_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "simulators_simulatorsession"
        indexes = [
            models.Index(fields=["module_progress", "status"], name="idx_simsession_mod_status"),
        ]


class SimulatorResult(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(
        SimulatorSession,
        on_delete=models.CASCADE,
        related_name="results",
    )
    run_number = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    validated_input_json = models.JSONField(default=dict, blank=True)
    output_data_json = models.JSONField(default=dict, blank=True)
    validation_errors_json = models.JSONField(default=list, blank=True)
    performance_score = models.DecimalField(max_digits=5, decimal_places=2, default=0)
    passed_rules = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "simulators_simulatorresult"
        constraints = [
            models.UniqueConstraint(fields=["session", "run_number"], name="uq_simresult_session_run"),
        ]
        indexes = [
            models.Index(fields=["session", "passed_rules"], name="idx_simresult_passed"),
        ]
