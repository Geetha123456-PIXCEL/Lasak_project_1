from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.progress.models import StudentLearningStepProgress, StudentModuleProgress
from apps.progress.services import ProgressionService
from apps.submissions.models import (
    StudentSubmission,
    SubmissionAttachment,
    SubmissionFeedback,
)

WORKSPACE_SECTIONS = [
    {"key": "marketing_strategy", "title": "Marketing Strategy", "module_number": 1},
    {"key": "customer_persona", "title": "Customer Persona", "module_number": 1},
    {"key": "competitor_research", "title": "Competitor Research", "module_number": 1},
    {"key": "website_audit", "title": "Website & Landing Page Audit", "module_number": 2},
    {"key": "seo_research", "title": "SEO Keyword & On-Page Research", "module_number": 3},
    {"key": "content_plan", "title": "Content Marketing Plan", "module_number": 4},
    {"key": "social_media_plan", "title": "Social Media Launch Plan", "module_number": 5},
    {"key": "google_ads_campaign", "title": "Google Ads Search Campaign", "module_number": 6},
    {"key": "meta_ads_campaign", "title": "Meta Ads Lead Campaign", "module_number": 7},
    {"key": "lead_nurturing", "title": "Email & WhatsApp Lead Nurturing", "module_number": 8},
    {"key": "marketing_analytics", "title": "GA4 & Marketing Analytics", "module_number": 9},
    {"key": "ai_agent_workflows", "title": "AI Agent Workflows & Security", "module_number": 14},
    {"key": "final_capstone", "title": "Final Capstone Project", "module_number": 18},
]

ALLOWED_MIME_TYPES = {
    "application/pdf",
    "image/png",
    "image/jpeg",
    "text/csv",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}
MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024  # 10 MB


class SubmissionService:
    @staticmethod
    def _serialize_submission(sub: StudentSubmission) -> dict:
        return {
            "id": str(sub.id),
            "module_number": sub.module_progress.module.number,
            "module_title": sub.module_progress.module.title,
            "submission_type": sub.submission_type,
            "status": sub.status,
            "version": sub.version,
            "payload_json": sub.payload_json,
            "submitted_at": sub.submitted_at,
            "updated_at": sub.updated_at,
            "attachments": [
                {
                    "id": str(att.id),
                    "file_name": att.file_name,
                    "file_url": att.file_url,
                    "mime_type": att.mime_type,
                    "file_size_bytes": att.file_size_bytes,
                }
                for att in sub.attachments.all()
            ],
            "feedback": [
                {
                    "id": str(fb.id),
                    "source": fb.source,
                    "feedback_text": fb.feedback_text,
                    "created_at": fb.created_at,
                }
                for fb in sub.feedback_entries.order_by("-created_at")
            ],
        }

    @staticmethod
    def get_workspace_overview(student) -> dict:
        overview = ProgressionService.get_overview(student)
        subs = (
            StudentSubmission.objects.filter(module_progress__enrollment__student=student)
            .select_related("module_progress__module")
            .prefetch_related("attachments", "feedback_entries")
            .order_by("module_progress__module__number", "-version")
        )
        by_key: dict[tuple[int, str], list] = {}
        for s in subs:
            key = (s.module_progress.module.number, s.submission_type)
            by_key.setdefault(key, []).append(SubmissionService._serialize_submission(s))

        mod_unlock_map = {m["module_number"]: m["is_unlocked"] for m in overview["modules"]}
        sections = []
        for sec in WORKSPACE_SECTIONS:
            m_num = sec["module_number"]
            versions = by_key.get((m_num, sec["key"]), [])
            sections.append(
                {
                    **sec,
                    "is_unlocked": mod_unlock_map.get(m_num, False),
                    "latest_submission": versions[0] if versions else None,
                    "version_history": versions,
                }
            )
        return {"sections": sections}

    @staticmethod
    @transaction.atomic
    def save_draft(student, module_number: int, submission_type: str, payload_json: dict) -> dict:
        mp = ProgressionService._get_accessible_module_progress(student, module_number)
        latest = (
            StudentSubmission.objects.filter(module_progress=mp, submission_type=submission_type)
            .order_by("-version")
            .first()
        )
        # Never overwrite an already submitted or approved submission
        if latest and latest.status == StudentSubmission.Status.DRAFT:
            latest.payload_json = payload_json or {}
            latest.save(update_fields=["payload_json", "updated_at"])
            sub = latest
        else:
            next_ver = (latest.version + 1) if latest else 1
            sub = StudentSubmission.objects.create(
                module_progress=mp,
                submission_type=submission_type,
                status=StudentSubmission.Status.DRAFT,
                version=next_ver,
                payload_json=payload_json or {},
            )
        return SubmissionService._serialize_submission(sub)

    @staticmethod
    @transaction.atomic
    def submit_deliverable(student, module_number: int, submission_type: str, payload_json: dict) -> dict:
        mp = ProgressionService._get_accessible_module_progress(student, module_number)
        if not payload_json or not isinstance(payload_json, dict):
            raise ValidationError({"payload_json": ["Deliverable content cannot be empty."]})

        latest = (
            StudentSubmission.objects.filter(module_progress=mp, submission_type=submission_type)
            .order_by("-version")
            .first()
        )
        if latest and latest.status == StudentSubmission.Status.DRAFT:
            sub = latest
            sub.payload_json = payload_json
        else:
            next_ver = (latest.version + 1) if latest else 1
            sub = StudentSubmission(
                module_progress=mp,
                submission_type=submission_type,
                version=next_ver,
                payload_json=payload_json,
            )

        sub.status = StudentSubmission.Status.SUBMITTED
        sub.submitted_at = timezone.now()
        sub.save()

        # Mark deliverable_submission step if currently at or past it
        step_obj = mp.step_progress.filter(
            step_type=StudentLearningStepProgress.StepType.DELIVERABLE_SUBMISSION
        ).first()
        if step_obj and step_obj.status != StudentLearningStepProgress.Status.COMPLETED:
            step_obj.status = StudentLearningStepProgress.Status.COMPLETED
            step_obj.completed_at = timezone.now()
            step_obj.save()

        SubmissionFeedback.objects.create(
            submission=sub,
            source=SubmissionFeedback.Source.SYSTEM,
            feedback_text=f"Deliverable v{sub.version} submitted successfully for Module {module_number:02d}.",
        )
        return SubmissionService._serialize_submission(sub)

    @staticmethod
    @transaction.atomic
    def add_attachment(user, submission_id: str, data: dict) -> dict:
        sub = StudentSubmission.objects.select_related("module_progress__enrollment__student__user").filter(
            id=submission_id
        ).first()
        if sub is None:
            raise ValidationError({"submission": ["Submission not found."]})
        if sub.module_progress.enrollment.student.user_id != user.id:
            raise PermissionDenied("You do not have permission to modify this submission.")
        if sub.status != StudentSubmission.Status.DRAFT:
            raise ValidationError({"submission": ["Attachments can only be added to draft submissions."]})

        mime = str(data.get("mime_type", "")).strip()
        size = int(data.get("file_size_bytes", 0))
        if mime not in ALLOWED_MIME_TYPES:
            raise ValidationError({"mime_type": ["Unsupported file type. Allowed: PDF, PNG, JPEG, CSV, DOCX."]})
        if size <= 0 or size > MAX_ATTACHMENT_BYTES:
            raise ValidationError({"file_size_bytes": ["File size must be between 1 byte and 10 MB."]})

        att = SubmissionAttachment.objects.create(
            submission=sub,
            file_name=str(data.get("file_name", "attachment")),
            file_url=str(data.get("file_url", "")),
            mime_type=mime,
            file_size_bytes=size,
        )
        return {
            "id": str(att.id),
            "file_name": att.file_name,
            "file_url": att.file_url,
            "mime_type": att.mime_type,
            "file_size_bytes": att.file_size_bytes,
        }

    @staticmethod
    def get_submission_for_user(user, submission_id: str) -> dict:
        sub = (
            StudentSubmission.objects.select_related("module_progress__enrollment__student__user")
            .prefetch_related("attachments", "feedback_entries")
            .filter(id=submission_id)
            .first()
        )
        if sub is None:
            raise ValidationError({"submission": ["Submission not found."]})
        is_owner = sub.module_progress.enrollment.student.user_id == user.id
        is_reviewer = getattr(user, "role", "") in ("instructor", "admin") or user.is_staff
        if not (is_owner or is_reviewer):
            raise PermissionDenied("You do not have permission to access this submission.")
        return SubmissionService._serialize_submission(sub)
