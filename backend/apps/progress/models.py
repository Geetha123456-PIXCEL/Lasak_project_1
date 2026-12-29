import uuid
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

LEARNING_STEP_SEQUENCE = [
    ("business_scenario", "Business Scenario"),
    ("concept_explanation", "Concept Explanation"),
    ("interactive_tool_tour", "Interactive Tool Tour"),
    ("guided_practice", "Guided Practice"),
    ("independent_challenge", "Independent Challenge"),
    ("deliverable_submission", "Deliverable Submission"),
    ("simulated_results", "Simulated Results"),
    ("assessment_feedback", "Assessment and Feedback"),
    ("mastery_check", "Mastery Check"),
    ("module_completion", "Module Completion"),
]


class CourseEnrollment(models.Model):
    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        COMPLETED = "completed", "Completed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(
        "students.StudentProfile",
        on_delete=models.CASCADE,
        related_name="enrollments",
    )
    course = models.ForeignKey(
        "curriculum.Course",
        on_delete=models.PROTECT,
        related_name="enrollments",
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.ACTIVE)
    current_module_number = models.PositiveSmallIntegerField(
        default=1, validators=[MinValueValidator(1), MaxValueValidator(18)]
    )
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "progress_courseenrollment"
        constraints = [
            models.UniqueConstraint(fields=["student", "course"], name="uq_enrollment_student_course"),
        ]
        indexes = [
            models.Index(fields=["student", "status"], name="idx_enrollment_student_status"),
        ]

    def __str__(self) -> str:
        return f"Enrollment({self.student.user.email} -> {self.course.slug})"


class StudentModuleProgress(models.Model):
    class Status(models.TextChoices):
        LOCKED = "locked", "Locked"
        UNLOCKED = "unlocked", "Unlocked"
        IN_PROGRESS = "in_progress", "In progress"
        SUBMITTED = "submitted", "Submitted"
        MASTERED = "mastered", "Completed"

    class Step(models.TextChoices):
        BUSINESS_SCENARIO = "business_scenario", "Business Scenario"
        CONCEPT_EXPLANATION = "concept_explanation", "Concept Explanation"
        INTERACTIVE_TOOL_TOUR = "interactive_tool_tour", "Interactive Tool Tour"
        GUIDED_PRACTICE = "guided_practice", "Guided Practice"
        INDEPENDENT_CHALLENGE = "independent_challenge", "Independent Challenge"
        DELIVERABLE_SUBMISSION = "deliverable_submission", "Deliverable Submission"
        SIMULATED_RESULTS = "simulated_results", "Simulated Results"
        ASSESSMENT_FEEDBACK = "assessment_feedback", "Assessment and Feedback"
        MASTERY_CHECK = "mastery_check", "Mastery Check"
        MODULE_COMPLETION = "module_completion", "Module Completion"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    enrollment = models.ForeignKey(
        CourseEnrollment,
        on_delete=models.CASCADE,
        related_name="module_progress",
    )
    module = models.ForeignKey(
        "curriculum.Module",
        on_delete=models.PROTECT,
        related_name="student_progress",
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.LOCKED)
    current_step = models.CharField(
        max_length=40, choices=Step.choices, default=Step.BUSINESS_SCENARIO
    )
    completed_steps = models.JSONField(default=list, blank=True)
    attempt_count = models.PositiveIntegerField(default=0)
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "progress_studentmoduleprogress"
        ordering = ["module__number"]
        constraints = [
            models.UniqueConstraint(fields=["enrollment", "module"], name="uq_modprog_enrollment_module"),
        ]
        indexes = [
            models.Index(fields=["enrollment", "status"], name="idx_modprog_enroll_status"),
        ]

    def __str__(self) -> str:
        return f"M{self.module.number:02d} [{self.status}] - {self.enrollment.student.user.email}"


class StudentLearningStepProgress(models.Model):
    class StepType(models.TextChoices):
        BUSINESS_SCENARIO = "business_scenario", "Business Scenario"
        CONCEPT_EXPLANATION = "concept_explanation", "Concept Explanation"
        INTERACTIVE_TOOL_TOUR = "interactive_tool_tour", "Interactive Tool Tour"
        GUIDED_PRACTICE = "guided_practice", "Guided Practice"
        INDEPENDENT_CHALLENGE = "independent_challenge", "Independent Challenge"
        DELIVERABLE_SUBMISSION = "deliverable_submission", "Deliverable Submission"
        SIMULATED_RESULTS = "simulated_results", "Simulated Results"
        ASSESSMENT_FEEDBACK = "assessment_feedback", "Assessment and Feedback"
        MASTERY_CHECK = "mastery_check", "Mastery Check"
        MODULE_COMPLETION = "module_completion", "Module Completion"

    class Status(models.TextChoices):
        NOT_STARTED = "not_started", "Not yet started"
        IN_PROGRESS = "in_progress", "In progress"
        COMPLETED = "completed", "Completed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module_progress = models.ForeignKey(
        StudentModuleProgress,
        on_delete=models.CASCADE,
        related_name="step_progress",
    )
    learning_unit = models.ForeignKey(
        "curriculum.LearningUnit",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="step_progress",
    )
    activity = models.ForeignKey(
        "curriculum.LearningActivity",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="step_progress",
    )
    order_index = models.PositiveSmallIntegerField(default=1)
    step_type = models.CharField(max_length=40, choices=StepType.choices)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.NOT_STARTED)
    activity_state = models.JSONField(default=dict, blank=True)
    started_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "progress_studentlearningstepprogress"
        ordering = ["order_index"]
        constraints = [
            models.UniqueConstraint(
                fields=["module_progress", "step_type"],
                name="uq_step_modprog_type",
            ),
        ]
        indexes = [
            models.Index(fields=["module_progress", "step_type"], name="idx_step_mod_type"),
        ]


class ModuleAttempt(models.Model):
    class Status(models.TextChoices):
        IN_PROGRESS = "in_progress", "In progress"
        PASSED = "passed", "Passed"
        FAILED = "failed", "Failed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    module_progress = models.ForeignKey(
        StudentModuleProgress,
        on_delete=models.CASCADE,
        related_name="attempts",
    )
    attempt_number = models.PositiveIntegerField(validators=[MinValueValidator(1)])
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.IN_PROGRESS)
    started_at = models.DateTimeField(auto_now_add=True)
    completed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "progress_moduleattempt"
        constraints = [
            models.UniqueConstraint(
                fields=["module_progress", "attempt_number"],
                name="uq_modattempt_progress_num",
            ),
        ]
