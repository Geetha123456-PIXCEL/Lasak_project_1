from django.test import TestCase
from rest_framework.test import APIClient

from apps.curriculum.models import LearningActivity, LearningUnit, Module


class LearningPlayerAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.reg_payload = {
            "full_name": "Rohan Verma",
            "email": "rohan@example.com",
            "password": "StrongPassword#2026",
            "password_confirm": "StrongPassword#2026",
        }
        reg = self.client.post("/api/v1/auth/register/", self.reg_payload, format="json").json()
        self.access = reg["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")

        m1 = Module.objects.get(number=1)
        LearningUnit.objects.create(
            module=m1,
            order_index=1,
            title="Test Unit",
            content_blocks=[
                {"type": "text", "body": "Sample explanation"},
                {"type": "key_takeaways", "items": ["Takeaway 1"]},
            ],
            interactive_config={
                "activities": [{"type": "reveal_card", "id": "rc1", "prompt": "Q?", "answer": "A!"}]
            },
        )

    def test_player_returns_backend_units_and_blocks_locked_modules(self):
        res_m1 = self.client.get("/api/v1/learning/modules/1/player/")
        self.assertEqual(res_m1.status_code, 200)
        data = res_m1.json()
        self.assertTrue(data["has_content"])
        self.assertEqual(len(data["learning_units"]), 1)
        self.assertEqual(data["learning_units"][0]["content_blocks"][0]["type"], "text")

        # Module 02 is locked
        res_m2 = self.client.get("/api/v1/learning/modules/2/player/")
        self.assertEqual(res_m2.status_code, 403)

    def test_save_step_progress_persists_across_relogin_and_blocks_locked_step(self):
        # Cannot save on a future locked step
        res_locked = self.client.put(
            "/api/v1/learning/modules/1/steps/guided_practice/save/",
            {"activity_state": {"note": "skip"}},
            format="json",
        )
        self.assertEqual(res_locked.status_code, 400)

        # Save on current step (business_scenario)
        res_save = self.client.put(
            "/api/v1/learning/modules/1/steps/business_scenario/save/",
            {"activity_state": {"short_response": "Saved answer"}},
            format="json",
        )
        self.assertEqual(res_save.status_code, 200)

        # Re-login and verify saved state persists
        login_res = self.client.post(
            "/api/v1/auth/login/",
            {"email": "rohan@example.com", "password": "StrongPassword#2026"},
            format="json",
        ).json()
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res['tokens']['access']}")

        player_res = self.client.get("/api/v1/learning/modules/1/player/").json()
        step_0 = player_res["module"]["steps"][0]
        self.assertEqual(step_0["activity_state"]["short_response"], "Saved answer")


class ActivityEngineAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        reg = self.client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Neha Kapoor",
                "email": "neha@example.com",
                "password": "StrongPassword#2026",
                "password_confirm": "StrongPassword#2026",
            },
            format="json",
        ).json()
        self.access = reg["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")

        self.m1 = Module.objects.get(number=1)
        self.mcq = LearningActivity.objects.create(
            module=self.m1,
            order_index=1,
            activity_type=LearningActivity.ActivityType.MULTIPLE_CHOICE,
            title="Funnel MCQ",
            instructions="Choose the conversion stage.",
            learning_objective="Identify funnel stages",
            input_config={"options": ["Awareness", "Conversion"], "allow_multiple": False},
            evaluation_config={"correct_indices": [1], "explanations": {"1": "Buying happens at Conversion."}},
            hints=["Think about where purchase occurs."],
        )
        self.short = LearningActivity.objects.create(
            module=self.m1,
            order_index=2,
            activity_type=LearningActivity.ActivityType.SHORT_ANSWER,
            title="Positioning Draft",
            instructions="Write a one-line positioning statement.",
            validation_rules={"min_length": 10},
            evaluation_config={"model_guidance": "State audience + unique benefit."},
        )
        self.kw = LearningActivity.objects.create(
            module=self.m1,
            order_index=3,
            activity_type=LearningActivity.ActivityType.KEYWORD_CLASSIFICATION,
            title="Intent Classifier",
            input_config={"keywords": ["what is seo", "buy running shoes"]},
            evaluation_config={
                "expected_intents": {
                    "what is seo": "informational",
                    "buy running shoes": "transactional",
                }
            },
        )
        self.campaign = LearningActivity.objects.create(
            module=self.m1,
            order_index=4,
            activity_type=LearningActivity.ActivityType.CAMPAIGN_PLANNING,
            title="Launch Plan",
            input_config={"channels": ["Google Search", "Instagram", "WhatsApp"]},
            validation_rules={"target_budget": 10000},
        )
        self.content = LearningActivity.objects.create(
            module=self.m1,
            order_index=5,
            activity_type=LearningActivity.ActivityType.CONTENT_CREATION,
            title="Ad Copy",
            validation_rules={"max_headline_chars": 50, "min_body_chars": 20},
        )
        self.workflow = LearningActivity.objects.create(
            module=self.m1,
            order_index=6,
            activity_type=LearningActivity.ActivityType.WORKFLOW_DESIGN,
            title="Lead Agent Flow",
        )

    def test_permission_validation_for_unauth_and_locked_module(self):
        unauth = APIClient()
        self.assertEqual(unauth.get("/api/v1/learning/modules/1/activities/").status_code, 401)
        self.assertEqual(self.client.get("/api/v1/learning/modules/2/activities/").status_code, 403)

    def test_multiple_choice_valid_incorrect_missing_and_retry(self):
        # Missing response
        res_empty = self.client.post(
            f"/api/v1/learning/modules/1/activities/{self.mcq.id}/submit/",
            {"response_json": {}},
            format="json",
        )
        self.assertEqual(res_empty.status_code, 400)

        # Incorrect answer
        res_wrong = self.client.post(
            f"/api/v1/learning/modules/1/activities/{self.mcq.id}/submit/",
            {"response_json": {"selected_indices": [0]}},
            format="json",
        ).json()
        self.assertFalse(res_wrong["passed"])
        self.assertEqual(res_wrong["score"], 0.0)
        self.assertTrue(len(res_wrong["feedback_json"]["improvements"]) > 0)

        # Retry with valid answer
        self.client.post(f"/api/v1/learning/modules/1/activities/{self.mcq.id}/retry/")
        res_ok = self.client.post(
            f"/api/v1/learning/modules/1/activities/{self.mcq.id}/submit/",
            {"response_json": {"selected_indices": [1]}},
            format="json",
        ).json()
        self.assertTrue(res_ok["passed"])
        self.assertEqual(res_ok["attempt_number"], 2)

    def test_save_resume_short_answer_and_alternative_wording_accepted(self):
        # Save partial draft
        self.client.put(
            f"/api/v1/learning/modules/1/activities/{self.short.id}/save/",
            {"response_json": {"text": "Draft text"}},
            format="json",
        )
        listed = self.client.get("/api/v1/learning/modules/1/activities/").json()["activities"]
        short_item = next(a for a in listed if a["id"] == str(self.short.id))
        self.assertEqual(short_item["latest_attempt"]["status"], "in_progress")
        self.assertEqual(short_item["latest_attempt"]["response_json"]["text"], "Draft text")

        # Submit valid alternative wording
        res = self.client.post(
            f"/api/v1/learning/modules/1/activities/{self.short.id}/submit/",
            {"response_json": {"text": "Fresh organic coffee delivered to busy remote workers."}},
            format="json",
        ).json()
        self.assertTrue(res["passed"])
        self.assertIn("Model guidance", res["feedback_json"]["why_it_matters"])

    def test_keyword_campaign_content_and_workflow_activities(self):
        # Keyword classification
        kw_res = self.client.post(
            f"/api/v1/learning/modules/1/activities/{self.kw.id}/submit/",
            {
                "response_json": {
                    "classifications": {
                        "what is seo": "informational",
                        "buy running shoes": "transactional",
                    }
                }
            },
            format="json",
        ).json()
        self.assertTrue(kw_res["passed"])
        self.assertEqual(kw_res["score"], 100.0)

        # Campaign planning
        camp_res = self.client.post(
            f"/api/v1/learning/modules/1/activities/{self.campaign.id}/submit/",
            {
                "response_json": {
                    "objective": "100 leads in 30 days",
                    "target_audience": "Local families",
                    "channels": ["Google Search", "Instagram"],
                    "budget_allocation": {"Google Search": 6000, "Instagram": 4000},
                }
            },
            format="json",
        ).json()
        self.assertTrue(camp_res["passed"])

        # Content creation
        cont_res = self.client.post(
            f"/api/v1/learning/modules/1/activities/{self.content.id}/submit/",
            {
                "response_json": {
                    "headline": "Book Your Free Trial Class Today",
                    "body": "Join small-batch evening classes designed for working professionals.",
                }
            },
            format="json",
        ).json()
        self.assertTrue(cont_res["passed"])

        # Workflow design
        wf_res = self.client.post(
            f"/api/v1/learning/modules/1/activities/{self.workflow.id}/submit/",
            {
                "response_json": {
                    "steps": [
                        {"role": "trigger", "label": "New Form"},
                        {"role": "processing", "label": "AI Classify"},
                        {"role": "conditions", "label": "If Hot"},
                        {"role": "approval", "label": "Manager Approves"},
                        {"role": "output", "label": "Send Email"},
                    ]
                }
            },
            format="json",
        ).json()
        self.assertTrue(wf_res["passed"])
        self.assertEqual(wf_res["score"], 100.0)
