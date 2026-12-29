from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.assessments.models import (
    Assessment,
    AssessmentAnswer,
    AssessmentAttempt,
    AssessmentQuestion,
    AssessmentResult,
)
from apps.curriculum.models import Module
from apps.curriculum.services import CurriculumStructureService
from apps.progress.models import (
    LEARNING_STEP_SEQUENCE,
    CourseEnrollment,
    ModuleAttempt,
    StudentLearningStepProgress,
    StudentModuleProgress,
)

MASTERY_MIN_SCORE = Decimal("70.00")
STEP_KEYS = [key for key, _ in LEARNING_STEP_SEQUENCE]
STEP_LABELS = dict(LEARNING_STEP_SEQUENCE)


class ProgressionService:
    @staticmethod
    def _init_module_steps(module_progress: StudentModuleProgress) -> None:
        existing = set(
            module_progress.step_progress.values_list("step_type", flat=True)
        )
        to_create = []
        for idx, (step_key, _) in enumerate(LEARNING_STEP_SEQUENCE, start=1):
            if step_key not in existing:
                status = (
                    StudentLearningStepProgress.Status.IN_PROGRESS
                    if idx == 1
                    else StudentLearningStepProgress.Status.NOT_STARTED
                )
                to_create.append(
                    StudentLearningStepProgress(
                        module_progress=module_progress,
                        order_index=idx,
                        step_type=step_key,
                        status=status,
                        started_at=timezone.now() if idx == 1 else None,
                    )
                )
        if to_create:
            StudentLearningStepProgress.objects.bulk_create(to_create)

    @staticmethod
    @transaction.atomic
    def initialize_student_enrollment(student) -> CourseEnrollment:
        course = CurriculumStructureService.ensure_default_course()
        enrollment, created = CourseEnrollment.objects.get_or_create(
            student=student,
            course=course,
            defaults={"status": CourseEnrollment.Status.ACTIVE, "current_module_number": 1},
        )
        modules = list(
            Module.objects.filter(phase__course=course).select_related("phase").order_by("number")
        )
        existing_mod_ids = set(
            enrollment.module_progress.values_list("module_id", flat=True)
        )
        for mod in modules:
            if mod.id not in existing_mod_ids:
                is_first = mod.number == 1
                mp = StudentModuleProgress.objects.create(
                    enrollment=enrollment,
                    module=mod,
                    status=(
                        StudentModuleProgress.Status.IN_PROGRESS
                        if is_first
                        else StudentModuleProgress.Status.LOCKED
                    ),
                    current_step=StudentModuleProgress.Step.BUSINESS_SCENARIO,
                    started_at=timezone.now() if is_first else None,
                )
                if is_first:
                    ProgressionService._init_module_steps(mp)
        return enrollment

    @staticmethod
    def _get_enrollment(student) -> CourseEnrollment:
        enrollment = (
            CourseEnrollment.objects.filter(student=student)
            .select_related("course")
            .first()
        )
        if enrollment is None:
            enrollment = ProgressionService.initialize_student_enrollment(student)
        return enrollment

    @staticmethod
    def _display_status_label(mp: StudentModuleProgress, current_mod_num: int) -> str:
        if mp.status == StudentModuleProgress.Status.MASTERED:
            return "Completed"
        if mp.module.number == current_mod_num:
            if mp.completed_steps:
                return "In progress"
            return "In progress" if mp.status == StudentModuleProgress.Status.IN_PROGRESS else "Available next"
        if mp.status == StudentModuleProgress.Status.UNLOCKED:
            return "Available next"
        return "Locked"

    @staticmethod
    def get_overview(student) -> dict:
        enrollment = ProgressionService._get_enrollment(student)
        progress_rows = list(
            enrollment.module_progress.select_related("module", "module__phase").order_by(
                "module__number"
            )
        )
        total_modules = len(progress_rows) or 18
        completed_count = sum(
            1 for mp in progress_rows if mp.status == StudentModuleProgress.Status.MASTERED
        )
        current_mp = next(
            (mp for mp in progress_rows if mp.module.number == enrollment.current_module_number),
            progress_rows[0] if progress_rows else None,
        )

        modules_payload = []
        for mp in progress_rows:
            is_unlocked = mp.status != StudentModuleProgress.Status.LOCKED
            modules_payload.append(
                {
                    "module_number": mp.module.number,
                    "title": mp.module.title,
                    "phase_number": mp.module.phase.number,
                    "phase_title": mp.module.phase.title,
                    "status": mp.status,
                    "display_label": ProgressionService._display_status_label(
                        mp, enrollment.current_module_number
                    ),
                    "is_unlocked": is_unlocked,
                    "is_completed": mp.status == StudentModuleProgress.Status.MASTERED,
                    "current_step": mp.current_step,
                    "completed_steps": mp.completed_steps,
                    "attempt_count": mp.attempt_count,
                }
            )

        return {
            "enrollment_id": str(enrollment.id),
            "course_title": enrollment.course.title,
            "enrollment_status": enrollment.status,
            "current_module_number": enrollment.current_module_number,
            "current_phase_number": current_mp.module.phase.number if current_mp else 1,
            "current_phase_title": current_mp.module.phase.title if current_mp else "",
            "current_module_title": current_mp.module.title if current_mp else "",
            "current_step": current_mp.current_step if current_mp else "business_scenario",
            "completed_modules_count": completed_count,
            "total_modules_count": total_modules,
            "completion_percentage": round((completed_count / total_modules) * 100),
            "modules": modules_payload,
        }

    @staticmethod
    def _get_accessible_module_progress(student, module_number: int) -> StudentModuleProgress:
        enrollment = ProgressionService._get_enrollment(student)
        mp = (
            enrollment.module_progress.select_related("module", "module__phase")
            .filter(module__number=module_number)
            .first()
        )
        if mp is None:
            raise ValidationError({"module": ["Module not found."]})
        if mp.status == StudentModuleProgress.Status.LOCKED:
            raise PermissionDenied(
                detail=f"Module {module_number:02d} is locked. Complete Module {enrollment.current_module_number:02d} first."
            )
        ProgressionService._init_module_steps(mp)
        return mp

    @staticmethod
    def get_module_detail(student, module_number: int) -> dict:
        mp = ProgressionService._get_accessible_module_progress(student, module_number)
        steps = [
            {
                "order_index": s.order_index,
                "step_type": s.step_type,
                "label": STEP_LABELS.get(s.step_type, s.step_type),
                "status": s.status,
                "display_label": s.get_status_display(),
                "activity_state": s.activity_state,
                "completed_at": s.completed_at,
            }
            for s in mp.step_progress.order_by("order_index")
        ]
        attempts = ProgressionService.get_attempts(student, module_number)
        return {
            "module_number": mp.module.number,
            "title": mp.module.title,
            "phase_number": mp.module.phase.number,
            "phase_title": mp.module.phase.title,
            "status": mp.status,
            "is_read_only": mp.status == StudentModuleProgress.Status.MASTERED,
            "current_step": mp.current_step,
            "completed_steps": mp.completed_steps,
            "attempt_count": mp.attempt_count,
            "passing_score": mp.module.passing_score,
            "steps": steps,
            "attempts": attempts,
        }

    @staticmethod
    @transaction.atomic
    def complete_step(student, module_number: int, step_type: str, activity_state: dict | None = None) -> dict:
        if step_type not in STEP_KEYS:
            raise ValidationError({"step_type": ["Invalid learning step."]})

        mp = ProgressionService._get_accessible_module_progress(student, module_number)
        if mp.status == StudentModuleProgress.Status.MASTERED:
            return ProgressionService.get_module_detail(student, module_number)

        target_idx = STEP_KEYS.index(step_type)

        # Prevent skipping ahead of incomplete prior steps
        for prior_key in STEP_KEYS[:target_idx]:
            if prior_key not in mp.completed_steps:
                raise ValidationError(
                    {"step": [f"Complete '{STEP_LABELS[prior_key]}' before completing '{STEP_LABELS[step_type]}'."]}
                )

        # Prevent completing mastery_check or module_completion without a passing assessment
        if step_type in ("mastery_check", "module_completion"):
            has_passed = AssessmentResult.objects.filter(
                attempt__module_progress=mp,
                passed=True,
                critical_failure=False,
                final_score__gte=MASTERY_MIN_SCORE,
            ).exists()
            if not has_passed:
                raise PermissionDenied(
                    detail="Mastery check requires a passing assessment score of at least 70 with no critical failures."
                )

        step_obj = mp.step_progress.get(step_type=step_type)
        step_obj.status = StudentLearningStepProgress.Status.COMPLETED
        step_obj.completed_at = timezone.now()
        if activity_state is not None:
            step_obj.activity_state = activity_state
        step_obj.save()

        if step_type not in mp.completed_steps:
            mp.completed_steps = [*mp.completed_steps, step_type]

        if target_idx + 1 < len(STEP_KEYS):
            next_key = STEP_KEYS[target_idx + 1]
            mp.current_step = next_key
            next_step = mp.step_progress.get(step_type=next_key)
            if next_step.status == StudentLearningStepProgress.Status.NOT_STARTED:
                next_step.status = StudentLearningStepProgress.Status.IN_PROGRESS
                next_step.started_at = timezone.now()
                next_step.save()
        mp.save()
        return ProgressionService.get_module_detail(student, module_number)

    @staticmethod
    @transaction.atomic
    def start_assessment(student, module_number: int) -> dict:
        mp = ProgressionService._get_accessible_module_progress(student, module_number)
        assessment, _ = Assessment.objects.get_or_create(
            module=mp.module,
            defaults={"title": f"Module {module_number:02d} Mastery Assessment", "passing_score": 70},
        )
        next_num = mp.assessment_attempts.count() + 1
        attempt = AssessmentAttempt.objects.create(
            module_progress=mp,
            assessment=assessment,
            attempt_number=next_num,
            status=AssessmentAttempt.Status.IN_PROGRESS,
        )
        ModuleAttempt.objects.get_or_create(
            module_progress=mp,
            attempt_number=next_num,
            defaults={"status": ModuleAttempt.Status.IN_PROGRESS},
        )
        mp.attempt_count = next_num
        mp.save(update_fields=["attempt_count", "updated_at"])
        return {
            "attempt_id": str(attempt.id),
            "attempt_number": attempt.attempt_number,
            "module_number": module_number,
            "passing_score": assessment.passing_score,
        }

    @staticmethod
    @transaction.atomic
    def submit_assessment(
        student,
        module_number: int,
        *,
        attempt_id: str | None = None,
        answers: list[dict] | None = None,
        score: float | None = None,
        critical_failure: bool = False,
        feedback_summary: str = "",
    ) -> dict:
        mp = ProgressionService._get_accessible_module_progress(student, module_number)
        assessment, _ = Assessment.objects.get_or_create(
            module=mp.module,
            defaults={"title": f"Module {module_number:02d} Mastery Assessment", "passing_score": 70},
        )

        if attempt_id:
            attempt = mp.assessment_attempts.filter(id=attempt_id).first()
            if attempt is None:
                raise ValidationError({"attempt_id": ["Assessment attempt not found."]})
        else:
            attempt = (
                mp.assessment_attempts.filter(status=AssessmentAttempt.Status.IN_PROGRESS)
                .order_by("-attempt_number")
                .first()
            )
            if attempt is None:
                started = ProgressionService.start_assessment(student, module_number)
                attempt = mp.assessment_attempts.get(id=started["attempt_id"])

        if attempt.status == AssessmentAttempt.Status.EVALUATED:
            raise ValidationError({"attempt": ["This attempt has already been evaluated. Start a retry."]})

        computed_score = Decimal("0.00")
        questions = list(assessment.questions.all())
        if questions and answers is not None:
            answer_map = {str(a.get("question_id")): a.get("selected_option_index") for a in answers}
            correct = 0
            for q in questions:
                selected = answer_map.get(str(q.id))
                is_right = selected == q.correct_option_index
                if is_right:
                    correct += 1
                if selected is not None:
                    AssessmentAnswer.objects.update_or_create(
                        attempt=attempt,
                        question=q,
                        defaults={"selected_option_index": selected, "is_correct": is_right},
                    )
            computed_score = Decimal(round((correct / len(questions)) * 100, 2))
        elif score is not None:
            computed_score = Decimal(str(score))
        else:
            raise ValidationError({"score": ["Provide answers or a valid assessment score."]})

        passed = (computed_score >= MASTERY_MIN_SCORE) and (not critical_failure)
        if not feedback_summary:
            if critical_failure:
                feedback_summary = "Critical assessment criteria failed. Review feedback and retry."
            elif not passed:
                feedback_summary = f"Score {computed_score}% is below the required 70% mastery threshold. Please review and retry."
            else:
                feedback_summary = "Mastery threshold met. You may now complete this module."

        attempt.status = AssessmentAttempt.Status.EVALUATED
        attempt.submitted_at = timezone.now()
        attempt.save()

        result = AssessmentResult.objects.create(
            attempt=attempt,
            quiz_score=computed_score,
            criterion_score=computed_score,
            final_score=computed_score,
            passed=passed,
            critical_failure=critical_failure,
            feedback_summary=feedback_summary,
        )

        mod_attempt = mp.attempts.filter(attempt_number=attempt.attempt_number).first()
        if mod_attempt:
            mod_attempt.status = (
                ModuleAttempt.Status.PASSED if passed else ModuleAttempt.Status.FAILED
            )
            mod_attempt.completed_at = timezone.now()
            mod_attempt.save()

        if passed:
            for key in ("assessment_feedback", "mastery_check"):
                step_obj = mp.step_progress.filter(step_type=key).first()
                if step_obj:
                    step_obj.status = StudentLearningStepProgress.Status.COMPLETED
                    step_obj.completed_at = timezone.now()
                    step_obj.save()
                if key not in mp.completed_steps:
                    mp.completed_steps = [*mp.completed_steps, key]
            mp.current_step = StudentModuleProgress.Step.MODULE_COMPLETION
            comp_step = mp.step_progress.filter(
                step_type=StudentLearningStepProgress.StepType.MODULE_COMPLETION
            ).first()
            if comp_step and comp_step.status == StudentLearningStepProgress.Status.NOT_STARTED:
                comp_step.status = StudentLearningStepProgress.Status.IN_PROGRESS
                comp_step.started_at = timezone.now()
                comp_step.save()
            mp.save()

        return {
            "attempt_id": str(attempt.id),
            "attempt_number": attempt.attempt_number,
            "final_score": float(result.final_score),
            "passed": result.passed,
            "critical_failure": result.critical_failure,
            "feedback_summary": result.feedback_summary,
        }

    @staticmethod
    def get_attempts(student, module_number: int) -> list[dict]:
        mp = ProgressionService._get_accessible_module_progress(student, module_number)
        attempts = mp.assessment_attempts.select_related("result").order_by("attempt_number")
        items = []
        for a in attempts:
            res = getattr(a, "result", None)
            items.append(
                {
                    "attempt_id": str(a.id),
                    "attempt_number": a.attempt_number,
                    "status": a.status,
                    "started_at": a.started_at,
                    "submitted_at": a.submitted_at,
                    "result": (
                        {
                            "final_score": float(res.final_score),
                            "passed": res.passed,
                            "critical_failure": res.critical_failure,
                            "feedback_summary": res.feedback_summary,
                            "evaluated_at": res.evaluated_at,
                        }
                        if res
                        else None
                    ),
                }
            )
        return items

    @staticmethod
    @transaction.atomic
    def complete_module(student, module_number: int) -> dict:
        mp = ProgressionService._get_accessible_module_progress(student, module_number)
        if mp.status == StudentModuleProgress.Status.MASTERED:
            return ProgressionService.get_overview(student)

        # Ensure all prior 9 steps are completed
        for required_key in STEP_KEYS[:-1]:
            if required_key not in mp.completed_steps:
                raise ValidationError(
                    {"steps": [f"Complete '{STEP_LABELS[required_key]}' before completing the module."]}
                )

        has_passed = AssessmentResult.objects.filter(
            attempt__module_progress=mp,
            passed=True,
            critical_failure=False,
            final_score__gte=MASTERY_MIN_SCORE,
        ).exists()
        if not has_passed:
            raise PermissionDenied(
                detail="Cannot complete module without passing the mastery assessment (>= 70, no critical failures)."
            )

        comp_step = mp.step_progress.get(
            step_type=StudentLearningStepProgress.StepType.MODULE_COMPLETION
        )
        comp_step.status = StudentLearningStepProgress.Status.COMPLETED
        comp_step.completed_at = timezone.now()
        comp_step.save()

        if "module_completion" not in mp.completed_steps:
            mp.completed_steps = [*mp.completed_steps, "module_completion"]
        mp.status = StudentModuleProgress.Status.MASTERED
        mp.completed_at = timezone.now()
        mp.save()

        enrollment = mp.enrollment
        if module_number < 18:
            next_mp = enrollment.module_progress.filter(module__number=module_number + 1).first()
            if next_mp and next_mp.status == StudentModuleProgress.Status.LOCKED:
                next_mp.status = StudentModuleProgress.Status.UNLOCKED
                next_mp.current_step = StudentModuleProgress.Step.BUSINESS_SCENARIO
                next_mp.started_at = timezone.now()
                next_mp.save()
                ProgressionService._init_module_steps(next_mp)
            enrollment.current_module_number = module_number + 1
            enrollment.save(update_fields=["current_module_number"])
        else:
            enrollment.status = CourseEnrollment.Status.COMPLETED
            enrollment.completed_at = timezone.now()
            enrollment.save(update_fields=["status", "completed_at"])

        return ProgressionService.get_overview(student)

    @staticmethod
    def get_unlocked_modules(student) -> list[dict]:
        overview = ProgressionService.get_overview(student)
        return [m for m in overview["modules"] if m["is_unlocked"]]
