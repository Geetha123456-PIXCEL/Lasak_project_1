import uuid
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models


class Course(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    slug = models.SlugField(unique=True, max_length=120)
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "curriculum_course"

    def __str__(self) -> str:
        return self.title


class LearningPhase(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    course = models.ForeignKey(Course, on_delete=models.CASCADE, related_name="phases")
    number = models.PositiveSmallIntegerField(validators=[MinValueValidator(1)])
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "curriculum_learningphase"
        ordering = ["number"]
        constraints = [
            models.UniqueConstraint(fields=["course", "number"], name="uq_phase_course_number"),
        ]

    def __str__(self) -> str:
        return f"Phase {self.number}: {self.title}"


class Module(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    phase = models.ForeignKey(LearningPhase, on_delete=models.CASCADE, related_name="modules")
    number = models.PositiveSmallIntegerField(validators=[MinValueValidator(1), MaxValueValidator(18)])
    order_index = models.PositiveSmallIntegerField(validators=[MinValueValidator(1)])
    title = models.CharField(max_length=255)
    goal = models.TextField(blank=True)
    passing_score = models.PositiveSmallIntegerField(
        default=70, validators=[MinValueValidator(1), MaxValueValidator(100)]
    )
    requires_simulator = models.BooleanField(default=False)
    requires_instructor_review = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "curriculum_module"
        ordering = ["number"]
        constraints = [
            models.UniqueConstraint(fields=["phase", "number"], name="uq_module_phase_number"),
            models.UniqueConstraint(fields=["phase", "order_index"], name="uq_module_phase_order"),
        ]
        indexes = [
            models.Index(fields=["number"], name="idx_module_number"),
        ]

    def __str__(self) -> str:
        return f"Module {self.number:02d}: {self.title}"


class LearningUnit(models.Model):
    class UnitType(models.TextChoices):
        CONCEPT = "concept", "Concept"
        EXAMPLE = "example", "Real-World Example"
        AI_CONNECTION = "ai_connection", "AI Agent Connection"
        TAKEAWAYS = "takeaways", "Key Takeaways"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module = models.ForeignKey(Module, on_delete=models.CASCADE, related_name="learning_units")
    order_index = models.PositiveSmallIntegerField(validators=[MinValueValidator(1)])
    title = models.CharField(max_length=255)
    unit_type = models.CharField(max_length=30, choices=UnitType.choices, default=UnitType.CONCEPT)
    content_markdown = models.TextField(blank=True)
    real_world_examples = models.JSONField(default=list, blank=True)
    ai_agent_connection = models.TextField(blank=True)
    key_takeaways = models.JSONField(default=list, blank=True)
    content_blocks = models.JSONField(default=list, blank=True)
    interactive_config = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "curriculum_learningunit"
        ordering = ["order_index"]
        constraints = [
            models.UniqueConstraint(fields=["module", "order_index"], name="uq_unit_module_order"),
        ]

    def __str__(self) -> str:
        return f"M{self.module.number:02d}.{self.order_index} {self.title}"


class Topic(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module = models.ForeignKey(Module, on_delete=models.CASCADE, related_name="topics")
    order_index = models.PositiveSmallIntegerField(validators=[MinValueValidator(1)])
    title = models.CharField(max_length=255)
    summary = models.TextField(blank=True)

    class Meta:
        db_table = "curriculum_topic"
        ordering = ["order_index"]
        constraints = [
            models.UniqueConstraint(fields=["module", "order_index"], name="uq_topic_module_order"),
        ]


class LearningObjective(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module = models.ForeignKey(Module, on_delete=models.CASCADE, related_name="objectives")
    order_index = models.PositiveSmallIntegerField(validators=[MinValueValidator(1)])
    description = models.TextField()

    class Meta:
        db_table = "curriculum_learningobjective"
        ordering = ["order_index"]
        constraints = [
            models.UniqueConstraint(fields=["module", "order_index"], name="uq_objective_module_order"),
        ]


class LearningActivity(models.Model):
    class ActivityType(models.TextChoices):
        MULTIPLE_CHOICE = "multiple_choice", "Multiple Choice"
        SHORT_ANSWER = "short_answer", "Short Answer"
        KEYWORD_CLASSIFICATION = "keyword_classification", "Keyword Classification"
        CAMPAIGN_PLANNING = "campaign_planning", "Campaign Planning"
        CONTENT_CREATION = "content_creation", "Content Creation"
        WORKFLOW_DESIGN = "workflow_design", "Workflow Design"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module = models.ForeignKey(Module, on_delete=models.CASCADE, related_name="activities")
    order_index = models.PositiveSmallIntegerField(validators=[MinValueValidator(1)])
    activity_type = models.CharField(
        max_length=40, choices=ActivityType.choices, default=ActivityType.SHORT_ANSWER
    )
    title = models.CharField(max_length=255)
    instructions = models.TextField(blank=True)
    learning_objective = models.TextField(blank=True)
    scenario = models.TextField(blank=True)
    expected_response_type = models.CharField(max_length=60, default="json")
    input_config = models.JSONField(default=dict, blank=True)
    validation_rules = models.JSONField(default=dict, blank=True)
    hints = models.JSONField(default=list, blank=True)
    evaluation_config = models.JSONField(default=dict, blank=True)
    steps_json = models.JSONField(default=list, blank=True)
    required_tools_json = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "curriculum_learningactivity"
        ordering = ["order_index"]
        constraints = [
            models.UniqueConstraint(fields=["module", "order_index"], name="uq_activity_module_order"),
        ]


class Deliverable(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module = models.ForeignKey(Module, on_delete=models.CASCADE, related_name="deliverables")
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    deliverable_format = models.CharField(max_length=80, blank=True)
    schema_json = models.JSONField(default=dict, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "curriculum_deliverable"
