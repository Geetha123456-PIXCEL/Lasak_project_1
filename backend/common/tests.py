from django.contrib.auth import get_user_model
from django.db import IntegrityError
from django.test import TestCase
from rest_framework.test import APIClient

from apps.administration.models import AuditLog
from apps.ai_services.models import AIInteraction
from apps.assessments.models import (
    Assessment,
    AssessmentAnswer,
    AssessmentAttempt,
    AssessmentCriterion,
    AssessmentQuestion,
    AssessmentResult,
)
from apps.curriculum.models import (
    Course,
    Deliverable,
    LearningActivity,
    LearningObjective,
    LearningPhase,
    LearningUnit,
    Module,
    Topic,
)
from apps.notifications.models import Notification
from apps.progress.models import (
    CourseEnrollment,
    ModuleAttempt,
    StudentLearningStepProgress,
    StudentModuleProgress,
)
from apps.simulators.models import (
    SimulatorConfiguration,
    SimulatorResult,
    SimulatorSession,
)
from apps.students.models import Achievement, PracticeBrand, StudentProfile
from apps.submissions.models import (
    CapstoneSubmission,
    StudentSubmission,
    SubmissionAttachment,
    SubmissionFeedback,
)

User = get_user_model()


class HealthCheckTests(TestCase):
    def test_health_endpoint_returns_ok(self):
        client = APIClient()
        response = client.get("/api/v1/health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")


class DatabaseSchemaModelTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="student@example.com",
            password="StrongPassword123!",
            first_name="Asha",
            last_name="Rao",
        )
        self.student = StudentProfile.objects.create(user=self.user, cohort_name="Cohort-A")
        self.course = Course.objects.create(slug="test-course", title="Test Course")
        self.phase = LearningPhase.objects.create(course=self.course, number=1, title="Phase 1")
        self.module = Module.objects.create(
            phase=self.phase,
            number=1,
            order_index=1,
            title="Test Module",
            requires_simulator=True,
        )
        self.unit = LearningUnit.objects.create(
            module=self.module, order_index=1, title="Unit 1"
        )
        self.activity = LearningActivity.objects.create(
            module=self.module, order_index=1, title="Activity 1"
        )
        self.deliverable = Deliverable.objects.create(module=self.module, title="Deliverable 1")
        self.enrollment = CourseEnrollment.objects.create(student=self.student, course=self.course)
        self.mod_progress = StudentModuleProgress.objects.create(
            enrollment=self.enrollment,
            module=self.module,
            status=StudentModuleProgress.Status.UNLOCKED,
        )

    def test_user_email_uniqueness(self):
        with self.assertRaises(IntegrityError):
            User.objects.create_user(email="student@example.com", password="AnotherPassword123!")

    def test_practice_brand_and_achievement_constraints(self):
        brand = PracticeBrand.objects.create(student=self.student, brand_name="BrewBox")
        self.assertEqual(brand.student, self.student)

        Achievement.objects.create(student=self.student, code="FIRST_MODULE", title="First Module")
        with self.assertRaises(IntegrityError):
            Achievement.objects.create(
                student=self.student, code="FIRST_MODULE", title="Duplicate"
            )

    def test_curriculum_ordering_and_uniqueness(self):
        Topic.objects.create(module=self.module, order_index=1, title="Topic 1")
        LearningObjective.objects.create(
            module=self.module, order_index=1, description="Objective 1"
        )
        with self.assertRaises(IntegrityError):
            LearningUnit.objects.create(module=self.module, order_index=1, title="Duplicate Unit")

    def test_progress_and_attempt_chain(self):
        step = StudentLearningStepProgress.objects.create(
            module_progress=self.mod_progress,
            learning_unit=self.unit,
            order_index=1,
            step_type=StudentLearningStepProgress.StepType.BUSINESS_SCENARIO,
            status=StudentLearningStepProgress.Status.COMPLETED,
        )
        self.assertEqual(step.module_progress, self.mod_progress)

        attempt = ModuleAttempt.objects.create(module_progress=self.mod_progress, attempt_number=1)
        self.assertEqual(attempt.attempt_number, 1)

        with self.assertRaises(IntegrityError):
            StudentModuleProgress.objects.create(enrollment=self.enrollment, module=self.module)

    def test_assessment_pipeline_relationships(self):
        assessment = Assessment.objects.create(module=self.module, title="M01 Assessment")
        AssessmentCriterion.objects.create(assessment=assessment, code="SMART", title="SMART Goal")
        question = AssessmentQuestion.objects.create(
            assessment=assessment,
            order_index=1,
            question_text="Sample question?",
            options_json=["A", "B"],
            correct_option_index=0,
        )
        attempt = AssessmentAttempt.objects.create(
            module_progress=self.mod_progress,
            assessment=assessment,
            attempt_number=1,
        )
        AssessmentAnswer.objects.create(
            attempt=attempt,
            question=question,
            selected_option_index=0,
            is_correct=True,
        )
        result = AssessmentResult.objects.create(
            attempt=attempt,
            quiz_score=100,
            criterion_score=100,
            final_score=100,
            passed=True,
            criterion_feedback_json={"SMART": "Clear"},
        )
        self.assertTrue(result.passed)

    def test_simulator_session_and_unique_run_number(self):
        config = SimulatorConfiguration.objects.create(
            module=self.module,
            simulator_type=SimulatorConfiguration.SimulatorType.LANDING_PAGE,
            title="Landing Page Sim",
        )
        session = SimulatorSession.objects.create(
            module_progress=self.mod_progress,
            configuration=config,
            input_state_json={"form_fields": 3},
        )
        res = SimulatorResult.objects.create(
            session=session,
            run_number=1,
            validated_input_json={"form_fields": 3},
            output_data_json={"estimated_cvr": 4.2},
            passed_rules=True,
        )
        self.assertTrue(res.passed_rules)

        with self.assertRaises(IntegrityError):
            SimulatorResult.objects.create(session=session, run_number=1)

    def test_submissions_ai_notifications_and_audit_logs(self):
        sub = StudentSubmission.objects.create(
            module_progress=self.mod_progress,
            deliverable=self.deliverable,
            version=1,
            payload_json={"summary": "Strategy"},
        )
        SubmissionAttachment.objects.create(
            submission=sub,
            file_name="strategy.pdf",
            file_url="https://example.com/strategy.pdf",
        )
        SubmissionFeedback.objects.create(
            submission=sub,
            author=self.user,
            source=SubmissionFeedback.Source.SYSTEM,
            feedback_text="Looks good",
        )
        capstone = CapstoneSubmission.objects.create(
            enrollment=self.enrollment,
            portfolio_slug="asha-rao-capstone",
        )
        ai = AIInteraction.objects.create(
            student=self.student,
            module=self.module,
            provider=AIInteraction.Provider.MOCK,
            model_name="mock-v1",
            feature_context=AIInteraction.FeatureContext.PROMPT_LAB,
            prompt_text="Test prompt",
            response_text="Test response",
        )
        notif = Notification.objects.create(
            user=self.user,
            title="Welcome",
            message="Module 01 unlocked",
        )
        audit = AuditLog.objects.create(
            actor=self.user,
            action="USER_REGISTERED",
            target_model="User",
            target_id=str(self.user.id),
        )
        self.assertEqual(capstone.enrollment, self.enrollment)
        self.assertEqual(ai.student, self.student)
        self.assertFalse(notif.is_read)
        self.assertEqual(audit.action, "USER_REGISTERED")
