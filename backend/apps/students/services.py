from datetime import timedelta
from django.db.models import Avg
from django.utils import timezone

from apps.assessments.models import AssessmentAttempt, AssessmentResult
from apps.notifications.models import Notification
from apps.progress.models import (
    LEARNING_STEP_SEQUENCE,
    StudentLearningStepProgress,
    StudentModuleProgress,
)
from apps.progress.services import STEP_LABELS, ProgressionService
from apps.students.models import StudentProfile
from apps.submissions.models import StudentSubmission


class DashboardService:
    @staticmethod
    def _compute_streak_days(activity_dates: set) -> int | None:
        if not activity_dates:
            return None
        today = timezone.now().date()
        cursor = today if today in activity_dates else (today - timedelta(days=1))
        if cursor not in activity_dates:
            return 0
        streak = 0
        while cursor in activity_dates:
            streak += 1
            cursor -= timedelta(days=1)
        return streak

    @staticmethod
    def get_dashboard_data(user) -> dict:
        student, _ = StudentProfile.objects.get_or_create(user=user)
        overview = ProgressionService.get_overview(student)

        progress_rows = list(
            StudentModuleProgress.objects.filter(enrollment_id=overview["enrollment_id"])
            .select_related("module", "module__phase")
            .order_by("module__number")
        )
        current_mp = next(
            (mp for mp in progress_rows if mp.module.number == overview["current_module_number"]),
            progress_rows[0] if progress_rows else None,
        )

        # Notifications
        unread_notifications_count = Notification.objects.filter(user=user, is_read=False).count()
        recent_notifications = [
            {
                "id": str(n.id),
                "title": n.title,
                "message": n.message,
                "is_read": n.is_read,
                "created_at": n.created_at,
            }
            for n in Notification.objects.filter(user=user)[:5]
        ]

        # Real learning & assessment statistics
        steps_completed = StudentLearningStepProgress.objects.filter(
            module_progress__enrollment_id=overview["enrollment_id"],
            status=StudentLearningStepProgress.Status.COMPLETED,
        ).count()

        assessments_attempted = AssessmentAttempt.objects.filter(
            module_progress__enrollment_id=overview["enrollment_id"]
        ).count()

        avg_score_raw = AssessmentResult.objects.filter(
            attempt__module_progress__enrollment_id=overview["enrollment_id"]
        ).aggregate(avg=Avg("final_score"))["avg"]
        average_assessment_score = round(float(avg_score_raw), 1) if avg_score_raw is not None else None

        # Streak calculation only from actual completed steps / evaluated assessments
        step_dates = set(
            StudentLearningStepProgress.objects.filter(
                module_progress__enrollment_id=overview["enrollment_id"],
                completed_at__isnull=False,
            ).values_list("completed_at__date", flat=True)
        )
        eval_dates = set(
            AssessmentResult.objects.filter(
                attempt__module_progress__enrollment_id=overview["enrollment_id"],
            ).values_list("evaluated_at__date", flat=True)
        )
        learning_streak_days = DashboardService._compute_streak_days(step_dates | eval_dates)

        # Recent learning activity events
        events = []
        for mp in progress_rows:
            if mp.started_at and (mp.completed_steps or mp.attempt_count > 0 or mp.completed_at):
                events.append(
                    {
                        "type": "module_started",
                        "title": f"Module {mp.module.number:02d} started",
                        "description": mp.module.title,
                        "timestamp": mp.started_at,
                    }
                )
            if mp.completed_at:
                events.append(
                    {
                        "type": "module_completed",
                        "title": f"Module {mp.module.number:02d} completed",
                        "description": f"Mastered {mp.module.title}",
                        "timestamp": mp.completed_at,
                    }
                )

        recent_steps = (
            StudentLearningStepProgress.objects.filter(
                module_progress__enrollment_id=overview["enrollment_id"],
                completed_at__isnull=False,
            )
            .select_related("module_progress__module")
            .order_by("-completed_at")[:6]
        )
        for s in recent_steps:
            events.append(
                {
                    "type": "step_completed",
                    "title": f"Step completed in Module {s.module_progress.module.number:02d}",
                    "description": STEP_LABELS.get(s.step_type, s.step_type),
                    "timestamp": s.completed_at,
                }
            )

        recent_subs = (
            StudentSubmission.objects.filter(
                module_progress__enrollment_id=overview["enrollment_id"],
                submitted_at__isnull=False,
            )
            .select_related("module_progress__module")
            .order_by("-submitted_at")[:4]
        )
        for sub in recent_subs:
            events.append(
                {
                    "type": "activity_submitted",
                    "title": f"Deliverable submitted for Module {sub.module_progress.module.number:02d}",
                    "description": sub.module_progress.module.title,
                    "timestamp": sub.submitted_at,
                }
            )

        recent_results = (
            AssessmentResult.objects.filter(
                attempt__module_progress__enrollment_id=overview["enrollment_id"]
            )
            .select_related("attempt__module_progress__module")
            .order_by("-evaluated_at")[:5]
        )
        for res in recent_results:
            mod_num = res.attempt.module_progress.module.number
            verdict = "Passed" if res.passed else "Needs Retry"
            events.append(
                {
                    "type": "assessment_completed",
                    "title": f"Module {mod_num:02d} Assessment ({verdict})",
                    "description": f"Attempt #{res.attempt.attempt_number}: {float(res.final_score)}%",
                    "timestamp": res.evaluated_at,
                }
            )

        events.sort(key=lambda e: e["timestamp"], reverse=True)
        recent_activity = events[:10]

        current_mod_completed_steps = len(current_mp.completed_steps) if current_mp else 0
        total_steps_per_module = len(LEARNING_STEP_SEQUENCE)

        return {
            "student": {
                "id": str(user.id),
                "first_name": user.first_name,
                "last_name": user.last_name,
                "full_name": f"{user.first_name} {user.last_name}".strip() or user.email,
                "email": user.email,
                "profile_image": student.profile_image,
                "role": user.role,
            },
            "notifications": {
                "unread_count": unread_notifications_count,
                "items": recent_notifications,
            },
            "course_progress": {
                "course_title": overview["course_title"],
                "completion_percentage": overview["completion_percentage"],
                "total_modules": overview["total_modules_count"],
                "completed_modules": overview["completed_modules_count"],
                "current_phase_number": overview["current_phase_number"],
                "current_phase_title": overview["current_phase_title"],
                "current_module_number": overview["current_module_number"],
                "current_module_title": overview["current_module_title"],
                "current_module_description": (
                    current_mp.module.goal
                    or f"Phase {overview['current_phase_number']}: {overview['current_phase_title']}"
                    if current_mp
                    else ""
                ),
                "current_step": overview["current_step"],
                "current_step_label": STEP_LABELS.get(overview["current_step"], overview["current_step"]),
                "current_module_completed_steps": current_mod_completed_steps,
                "current_module_total_steps": total_steps_per_module,
            },
            "modules": overview["modules"],
            "statistics": {
                "modules_completed": overview["completed_modules_count"],
                "learning_steps_completed": steps_completed,
                "assessments_attempted": assessments_attempted,
                "average_assessment_score": average_assessment_score,
                "learning_streak_days": learning_streak_days,
            },
            "recent_activity": recent_activity,
        }
