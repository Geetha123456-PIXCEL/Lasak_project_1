from django.test import TestCase
from rest_framework.test import APIClient

from apps.curriculum.models import LearningUnit, Module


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
