from decimal import Decimal
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.curriculum.models import LearningActivity
from apps.learning.models import StudentActivityAttempt
from apps.progress.services import ProgressionService

VALID_SEARCH_INTENTS = {"informational", "navigational", "commercial", "transactional"}
REQUIRED_WORKFLOW_ROLES = ["trigger", "processing", "conditions", "approval", "output"]


def _build_feedback(
    *,
    correct_points: list[str],
    improvements: list[str],
    why_it_matters: str,
    hint: str,
    next_action: str,
) -> dict:
    return {
        "correct_points": correct_points,
        "improvements": improvements,
        "why_it_matters": why_it_matters,
        "hint": hint,
        "next_action": next_action,
    }


def _default_hint(activity: LearningActivity) -> str:
    if activity.hints and isinstance(activity.hints, list):
        return str(activity.hints[0])
    return "Review the learning objective and instructions carefully before retrying."


def _evaluate_multiple_choice(activity: LearningActivity, response: dict) -> tuple[Decimal, bool, dict]:
    selected = response.get("selected_indices")
    if not isinstance(selected, list) or len(selected) == 0:
        raise ValidationError({"selected_indices": ["Select at least one answer option."]})

    allow_multiple = bool(activity.input_config.get("allow_multiple", False))
    if not allow_multiple and len(selected) > 1:
        raise ValidationError({"selected_indices": ["Only one answer option may be selected."]})

    correct_indices = set(activity.evaluation_config.get("correct_indices", []))
    selected_set = set(selected)
    option_explanations = activity.evaluation_config.get("explanations", {})
    options = activity.input_config.get("options", [])

    if not correct_indices:
        raise ValidationError({"evaluation_config": ["Activity has no configured correct answers."]})

    correct_chosen = selected_set & correct_indices
    wrong_chosen = selected_set - correct_indices
    missed = correct_indices - selected_set

    if selected_set == correct_indices:
        score = Decimal("100.00")
        passed = True
    else:
        raw = max(0, (len(correct_chosen) - len(wrong_chosen)) / len(correct_indices)) * 100
        score = Decimal(str(round(raw, 2)))
        passed = False

    correct_points = [
        f"Selected '{options[i] if i < len(options) else i}': {option_explanations.get(str(i), 'Matches the core concept.')}"
        for i in sorted(correct_chosen)
    ]
    improvements = [
        f"Option '{options[i] if i < len(options) else i}' is incorrect: {option_explanations.get(str(i), 'Does not satisfy the scenario requirement.')}"
        for i in sorted(wrong_chosen)
    ]
    if missed:
        improvements.append(f"You missed {len(missed)} required correct option(s).")

    feedback = _build_feedback(
        correct_points=correct_points or ["You submitted a valid option format."],
        improvements=improvements,
        why_it_matters=activity.evaluation_config.get(
            "why_it_matters",
            "Accurate conceptual judgment ensures you apply the right marketing tactic to each business goal.",
        ),
        hint=_default_hint(activity),
        next_action="Continue to the next step." if passed else "Review the option explanations and retry.",
    )
    return score, passed, feedback


def _evaluate_short_answer(activity: LearningActivity, response: dict) -> tuple[Decimal | None, bool, dict]:
    text = str(response.get("text", "")).strip()
    if not text:
        raise ValidationError({"text": ["Please write a response before submitting."]})

    min_len = int(activity.validation_rules.get("min_length", 15))
    max_len = int(activity.validation_rules.get("max_length", 2000))
    if len(text) < min_len:
        raise ValidationError({"text": [f"Response must be at least {min_len} characters (currently {len(text)})."]})
    if len(text) > max_len:
        raise ValidationError({"text": [f"Response must not exceed {max_len} characters."]})

    rubric_elements = activity.evaluation_config.get("rubric_keywords", [])
    matched_concepts = [kw for kw in rubric_elements if kw.lower() in text.lower()]
    model_guidance = activity.evaluation_config.get(
        "model_guidance",
        "A strong response clearly addresses the customer problem, channel rationale, and measurable outcome.",
    )

    correct_points = [
        f"Your response meets the required depth ({len(text)} characters).",
        "Saved for review; open-ended responses accept valid alternative phrasings.",
    ]
    if matched_concepts:
        correct_points.append(f"Addressed key concepts: {', '.join(matched_concepts)}.")

    improvements = []
    if rubric_elements and not matched_concepts:
        improvements.append(
            "Consider explicitly connecting your answer to the target audience, offer, or measurable KPI."
        )

    feedback = _build_feedback(
        correct_points=correct_points,
        improvements=improvements,
        why_it_matters=f"{activity.evaluation_config.get('why_it_matters', 'Clear written articulation translates strategy into action.')} Model guidance: {model_guidance}",
        hint=_default_hint(activity),
        next_action="Compare your wording against the model guidance and proceed when ready.",
    )
    # Open-ended short answers are never rejected just for differing from sample wording
    return None, True, feedback


def _evaluate_keyword_classification(activity: LearningActivity, response: dict) -> tuple[Decimal, bool, dict]:
    classifications = response.get("classifications")
    expected = activity.evaluation_config.get("expected_intents", {})
    if not isinstance(classifications, dict) or not expected:
        raise ValidationError({"classifications": ["Provide intent classifications for the keywords."]})

    missing = [kw for kw in expected if not classifications.get(kw)]
    if missing:
        raise ValidationError({"classifications": [f"Classify all keywords. Missing: {', '.join(missing[:3])}"]})

    for kw, intent in classifications.items():
        if intent not in VALID_SEARCH_INTENTS:
            raise ValidationError({"classifications": [f"Invalid intent '{intent}' for '{kw}'."]})

    correct_list = []
    wrong_list = []
    for kw, expected_intent in expected.items():
        chosen = classifications.get(kw)
        if chosen == expected_intent:
            correct_list.append(f"'{kw}' correctly classified as {expected_intent}.")
        else:
            wrong_list.append(
                f"'{kw}' was marked '{chosen}', but reflects '{expected_intent}' intent."
            )

    score = Decimal(str(round((len(correct_list) / len(expected)) * 100, 2)))
    passed = score >= Decimal("70.00")

    feedback = _build_feedback(
        correct_points=correct_list or ["All keywords were assigned a valid intent category."],
        improvements=wrong_list,
        why_it_matters="Matching page content to search intent (Informational, Navigational, Commercial, Transactional) determines whether a page can rank and convert.",
        hint=_default_hint(activity),
        next_action="Proceed to the next activity." if passed else "Re-evaluate the flagged keywords and retry.",
    )
    return score, passed, feedback


def _evaluate_campaign_planning(activity: LearningActivity, response: dict) -> tuple[Decimal, bool, dict]:
    objective = str(response.get("objective", "")).strip()
    audience = str(response.get("target_audience", "")).strip()
    channels = response.get("channels", [])
    budget_map = response.get("budget_allocation", {})

    if not objective:
        raise ValidationError({"objective": ["Campaign objective is required."]})
    if not audience:
        raise ValidationError({"target_audience": ["Target audience is required."]})
    if not isinstance(channels, list) or len(channels) == 0:
        raise ValidationError({"channels": ["Select at least one marketing channel."]})
    if not isinstance(budget_map, dict) or not budget_map:
        raise ValidationError({"budget_allocation": ["Allocate budget across your chosen channels."]})

    total_budget = sum(float(v) for v in budget_map.values() if isinstance(v, (int, float)) or str(v).isdigit())
    if total_budget <= 0:
        raise ValidationError({"budget_allocation": ["Total allocated budget must be greater than 0."]})

    target_budget = activity.validation_rules.get("target_budget")
    correct_points = [
        f"Defined objective ('{objective}') and target audience.",
        f"Selected {len(channels)} channel(s) with total budget {total_budget}.",
    ]
    improvements = []
    criteria_met = 3  # objective, audience, channels

    if target_budget is not None and abs(total_budget - float(target_budget)) > 0.01:
        improvements.append(f"Total budget ({total_budget}) must equal the scenario budget ({target_budget}).")
    else:
        criteria_met += 1
        correct_points.append("Budget allocation matches the campaign budget constraint.")

    if len(channels) >= 2:
        criteria_met += 1
        correct_points.append("Multi-channel mix supports full-funnel coverage.")
    else:
        improvements.append("Consider pairing at least 2 complementary channels (e.g., Search + Retargeting).")

    score = Decimal(str(round((criteria_met / 5) * 100, 2)))
    passed = len(improvements) == 0 or score >= Decimal("70.00")

    feedback = _build_feedback(
        correct_points=correct_points,
        improvements=improvements,
        why_it_matters="Without clear objective-to-channel-to-budget alignment, ad spend leaks into low-intent clicks.",
        hint=_default_hint(activity),
        next_action="Save and continue." if passed else "Adjust your budget total or channel mix and resubmit.",
    )
    return score, passed, feedback


def _evaluate_content_creation(activity: LearningActivity, response: dict) -> tuple[Decimal, bool, dict]:
    headline = str(response.get("headline", "")).strip()
    body = str(response.get("body", "")).strip()
    if not headline or not body:
        raise ValidationError({"content": ["Both headline and body content are required."]})

    max_headline = int(activity.validation_rules.get("max_headline_chars", 120))
    min_body = int(activity.validation_rules.get("min_body_chars", 30))
    if len(headline) > max_headline:
        raise ValidationError({"headline": [f"Headline exceeds {max_headline} characters."]})
    if len(body) < min_body:
        raise ValidationError({"body": [f"Body content must be at least {min_body} characters."]})

    rubric = activity.evaluation_config.get(
        "rubric_criteria",
        [
            {"id": "clarity", "label": "Clear headline & value proposition"},
            {"id": "cta", "label": "Includes an actionable next step (CTA)"},
            {"id": "depth", "label": "Sufficient detail for the audience"},
        ],
    )
    cta_words = ("book", "get", "start", "join", "download", "claim", "order", "try", "learn", "shop", "sign up")
    has_cta = any(w in body.lower() or w in headline.lower() for w in cta_words)

    correct_points = [
        f"Headline fits within {max_headline} characters ({len(headline)} chars).",
        f"Body provides {len(body)} characters of substantive copy.",
    ]
    improvements = []
    passed_count = 2
    if has_cta:
        passed_count += 1
        correct_points.append("Includes a clear action-oriented Call-to-Action.")
    else:
        improvements.append("Add a specific Call-to-Action (e.g., 'Book Now', 'Download Guide', 'Get Free Trial').")

    total_criteria = max(len(rubric), 3)
    score = Decimal(str(round((passed_count / total_criteria) * 100, 2)))
    passed = score >= Decimal("70.00")

    feedback = _build_feedback(
        correct_points=correct_points,
        improvements=improvements,
        why_it_matters="Rubric-aligned copy balances concise hooks with a clear next step so readers convert.",
        hint=_default_hint(activity),
        next_action="Proceed when satisfied." if passed else "Refine your CTA and resubmit.",
    )
    return score, passed, feedback


def _evaluate_workflow_design(activity: LearningActivity, response: dict) -> tuple[Decimal, bool, dict]:
    steps = response.get("steps")
    if not isinstance(steps, list) or len(steps) == 0:
        raise ValidationError({"steps": ["Arrange at least one workflow step."]})

    required_roles = activity.validation_rules.get("required_roles", REQUIRED_WORKFLOW_ROLES)
    roles_present = [str(s.get("role", "")).lower() for s in steps if isinstance(s, dict)]

    missing_roles = [r for r in required_roles if r not in roles_present]
    correct_points = []
    improvements = []

    if not missing_roles:
        correct_points.append("All required workflow stages (trigger, processing, conditions, approval, output) are present.")
    else:
        improvements.append(f"Missing required workflow stage(s): {', '.join(missing_roles)}.")

    order_valid = True
    if roles_present and roles_present[0] != "trigger":
        order_valid = False
        improvements.append("Workflow must start with a 'trigger' step.")
    elif roles_present and roles_present[0] == "trigger":
        correct_points.append("Workflow correctly starts with a trigger event.")

    if "output" in roles_present and "approval" in roles_present:
        if roles_present.index("approval") > roles_present.index("output"):
            order_valid = False
            improvements.append("Human 'approval' should occur before the final 'output' action.")
        else:
            correct_points.append("Human approval gate is positioned safely before final output.")

    present_score = (len(required_roles) - len(missing_roles)) / max(len(required_roles), 1)
    if not order_valid:
        present_score = max(0.0, present_score - 0.25)
    score = Decimal(str(round(present_score * 100, 2)))
    passed = len(missing_roles) == 0 and order_valid

    structure_explanation = activity.evaluation_config.get(
        "workflow_explanation",
        "Standard reliable agent workflow: Trigger -> Processing -> Conditions (IF/ELSE) -> Human Approval -> Output.",
    )
    feedback = _build_feedback(
        correct_points=correct_points or ["Workflow steps recorded."],
        improvements=improvements,
        why_it_matters=f"{structure_explanation} Separating processing from approval prevents unverified AI actions.",
        hint=_default_hint(activity),
        next_action="Proceed to the next step." if passed else "Reorder or add the missing workflow stages and retry.",
    )
    return score, passed, feedback


EVALUATORS = {
    LearningActivity.ActivityType.MULTIPLE_CHOICE: _evaluate_multiple_choice,
    LearningActivity.ActivityType.SHORT_ANSWER: _evaluate_short_answer,
    LearningActivity.ActivityType.KEYWORD_CLASSIFICATION: _evaluate_keyword_classification,
    LearningActivity.ActivityType.CAMPAIGN_PLANNING: _evaluate_campaign_planning,
    LearningActivity.ActivityType.CONTENT_CREATION: _evaluate_content_creation,
    LearningActivity.ActivityType.WORKFLOW_DESIGN: _evaluate_workflow_design,
}


class ActivityEngineService:
    @staticmethod
    def _serialize_attempt(attempt: StudentActivityAttempt | None) -> dict | None:
        if attempt is None:
            return None
        return {
            "attempt_id": str(attempt.id),
            "attempt_number": attempt.attempt_number,
            "status": attempt.status,
            "response_json": attempt.response_json,
            "score": float(attempt.score) if attempt.score is not None else None,
            "passed": attempt.passed,
            "feedback_json": attempt.feedback_json,
            "started_at": attempt.started_at,
            "completed_at": attempt.completed_at,
        }

    @staticmethod
    def list_module_activities(student, module_number: int) -> list[dict]:
        mp = ProgressionService._get_accessible_module_progress(student, module_number)
        activities = LearningActivity.objects.filter(module=mp.module).order_by("order_index")
        attempts_qs = StudentActivityAttempt.objects.filter(module_progress=mp).order_by("attempt_number")

        attempts_by_act: dict = {}
        for att in attempts_qs:
            attempts_by_act.setdefault(att.activity_id, []).append(att)

        payload = []
        for act in activities:
            act_attempts = attempts_by_act.get(act.id, [])
            latest = act_attempts[-1] if act_attempts else None
            payload.append(
                {
                    "id": str(act.id),
                    "order_index": act.order_index,
                    "activity_type": act.activity_type,
                    "title": act.title,
                    "instructions": act.instructions or act.scenario,
                    "learning_objective": act.learning_objective,
                    "expected_response_type": act.expected_response_type,
                    "input_config": act.input_config,
                    "validation_rules": act.validation_rules,
                    "hints": act.hints,
                    "latest_attempt": ActivityEngineService._serialize_attempt(latest),
                    "attempt_history": [
                        ActivityEngineService._serialize_attempt(a) for a in act_attempts
                    ],
                }
            )
        return payload

    @staticmethod
    def _get_activity(mp, activity_id: str) -> LearningActivity:
        act = LearningActivity.objects.filter(id=activity_id, module=mp.module).first()
        if act is None:
            raise ValidationError({"activity": ["Activity not found in this module."]})
        return act

    @staticmethod
    @transaction.atomic
    def save_draft(student, module_number: int, activity_id: str, response_json: dict) -> dict:
        mp = ProgressionService._get_accessible_module_progress(student, module_number)
        act = ActivityEngineService._get_activity(mp, activity_id)

        latest = (
            StudentActivityAttempt.objects.filter(module_progress=mp, activity=act)
            .order_by("-attempt_number")
            .first()
        )
        if latest and latest.status == StudentActivityAttempt.Status.IN_PROGRESS:
            latest.response_json = response_json or {}
            latest.save(update_fields=["response_json", "updated_at"])
            attempt = latest
        else:
            next_num = (latest.attempt_number + 1) if latest else 1
            attempt = StudentActivityAttempt.objects.create(
                module_progress=mp,
                activity=act,
                attempt_number=next_num,
                status=StudentActivityAttempt.Status.IN_PROGRESS,
                response_json=response_json or {},
            )
        return ActivityEngineService._serialize_attempt(attempt)

    @staticmethod
    @transaction.atomic
    def submit_activity(student, module_number: int, activity_id: str, response_json: dict) -> dict:
        mp = ProgressionService._get_accessible_module_progress(student, module_number)
        act = ActivityEngineService._get_activity(mp, activity_id)

        evaluator = EVALUATORS.get(act.activity_type)
        if evaluator is None:
            raise ValidationError({"activity_type": ["Unsupported activity type."]})

        score, passed, feedback = evaluator(act, response_json or {})

        latest = (
            StudentActivityAttempt.objects.filter(module_progress=mp, activity=act)
            .order_by("-attempt_number")
            .first()
        )
        if latest and latest.status == StudentActivityAttempt.Status.IN_PROGRESS:
            attempt = latest
        else:
            next_num = (latest.attempt_number + 1) if latest else 1
            attempt = StudentActivityAttempt(
                module_progress=mp,
                activity=act,
                attempt_number=next_num,
            )

        attempt.response_json = response_json or {}
        attempt.score = score
        attempt.passed = passed
        attempt.feedback_json = feedback
        attempt.status = (
            StudentActivityAttempt.Status.COMPLETED
            if passed
            else StudentActivityAttempt.Status.NEEDS_REVISION
        )
        attempt.completed_at = timezone.now()
        attempt.save()
        return ActivityEngineService._serialize_attempt(attempt)

    @staticmethod
    @transaction.atomic
    def retry_activity(student, module_number: int, activity_id: str) -> dict:
        mp = ProgressionService._get_accessible_module_progress(student, module_number)
        act = ActivityEngineService._get_activity(mp, activity_id)

        latest = (
            StudentActivityAttempt.objects.filter(module_progress=mp, activity=act)
            .order_by("-attempt_number")
            .first()
        )
        next_num = (latest.attempt_number + 1) if latest else 1
        attempt = StudentActivityAttempt.objects.create(
            module_progress=mp,
            activity=act,
            attempt_number=next_num,
            status=StudentActivityAttempt.Status.IN_PROGRESS,
            response_json={},
        )
        return ActivityEngineService._serialize_attempt(attempt)
