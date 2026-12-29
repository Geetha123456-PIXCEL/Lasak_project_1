import uuid
from django.db import models


class AIInteraction(models.Model):
    class Provider(models.TextChoices):
        OPENAI = "openai", "OpenAI"
        ANTHROPIC = "anthropic", "Anthropic"
        GEMINI = "gemini", "Google Gemini"
        MOCK = "mock", "Mock Deterministic"

    class FeatureContext(models.TextChoices):
        MODEL_COMPARE = "model_compare", "Model Comparison (M10)"
        PROMPT_LAB = "prompt_lab", "Prompt Engineering Lab (M11)"
        AGENT_RUNNER = "agent_runner", "Agent Simulation Runner (M12-M16)"
        RUBRIC_ADVISOR = "rubric_advisor", "Advisory Rubric Feedback"
        SECURITY_TEST = "security_test", "Security & Prompt Injection Lab (M17)"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(
        "students.StudentProfile",
        on_delete=models.CASCADE,
        related_name="ai_interactions",
    )
    module = models.ForeignKey(
        "curriculum.Module",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="ai_interactions",
    )
    provider = models.CharField(max_length=20, choices=Provider.choices)
    model_name = models.CharField(max_length=120)
    feature_context = models.CharField(max_length=30, choices=FeatureContext.choices)
    prompt_text = models.TextField()
    response_text = models.TextField(blank=True)
    tokens_in = models.PositiveIntegerField(default=0)
    tokens_out = models.PositiveIntegerField(default=0)
    estimated_cost_usd = models.DecimalField(max_digits=10, decimal_places=6, default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ai_services_aiinteraction"
        indexes = [
            models.Index(fields=["student", "created_at"], name="idx_ai_student_created"),
            models.Index(fields=["feature_context", "created_at"], name="idx_ai_ctx_created"),
        ]
