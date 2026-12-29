from django.test import TestCase
from rest_framework.test import APIClient

from apps.progress.models import LEARNING_STEP_SEQUENCE


class SequentialProgressionTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.reg_payload = {
            "full_name": "Karan Mehta",
            "email": "karan@example.com",
            "password": "StrongPassword#2026",
            "password_confirm": "StrongPassword#2026",
        }
        reg = self.client.post("/api/v1/auth/register/", self.reg_payload, format="json").json()
        self.access = reg["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")

    def _complete_first_seven_steps(self, module_number: int):
        for step_key, _ in LEARNING_STEP_SEQUENCE[:7]:
            res = self.client.post(
                f"/api/v1/progress/modules/{module_number}/steps/{step_key}/complete/",
                {"activity_state": {"saved": True}},
                format="json",
            )
            self.assertEqual(res.status_code, 200)

    def test_new_student_starts_at_module_01_and_module_02_locked(self):
        overview = self.client.get("/api/v1/progress/overview/").json()
        self.assertEqual(overview["current_module_number"], 1)
        self.assertEqual(overview["current_step"], "business_scenario")
        self.assertEqual(overview["total_modules_count"], 18)
        self.assertTrue(overview["modules"][0]["is_unlocked"])
        self.assertFalse(overview["modules"][1]["is_unlocked"])
        self.assertEqual(overview["modules"][1]["display_label"], "Locked")

        # Direct API access to locked Module 02 is denied
        res_m2 = self.client.get("/api/v1/progress/modules/2/")
        self.assertEqual(res_m2.status_code, 403)

    def test_cannot_unlock_modules_through_direct_api_requests(self):
        # Attempt to complete Module 01 without steps or mastery
        res_complete = self.client.post("/api/v1/progress/modules/1/complete/")
        self.assertEqual(res_complete.status_code, 400)

        # Attempt to complete Module 02 directly
        res_m2_complete = self.client.post("/api/v1/progress/modules/2/complete/")
        self.assertEqual(res_m2_complete.status_code, 403)

        # Attempt to skip directly to module_completion step
        res_skip = self.client.post(
            "/api/v1/progress/modules/1/steps/module_completion/complete/",
            {},
            format="json",
        )
        self.assertEqual(res_skip.status_code, 400)

    def test_score_below_70_and_critical_failure_prevent_progression_and_record_retries(self):
        self._complete_first_seven_steps(1)

        # Attempt 1: Score below 70
        self.client.post("/api/v1/progress/modules/1/assessments/start/")
        fail_res = self.client.post(
            "/api/v1/progress/modules/1/assessments/submit/",
            {"score": 65},
            format="json",
        ).json()
        self.assertFalse(fail_res["passed"])
        self.assertEqual(fail_res["attempt_number"], 1)

        # Module 01 cannot be completed yet
        self.assertEqual(self.client.post("/api/v1/progress/modules/1/complete/").status_code, 400)

        # Attempt 2: Retry with score >= 70 BUT critical_failure=True
        self.client.post("/api/v1/progress/modules/1/assessments/retry/")
        crit_res = self.client.post(
            "/api/v1/progress/modules/1/assessments/submit/",
            {"score": 85, "critical_failure": True},
            format="json",
        ).json()
        self.assertFalse(crit_res["passed"])
        self.assertTrue(crit_res["critical_failure"])
        self.assertEqual(crit_res["attempt_number"], 2)

        # Attempt 3: Retry and pass
        self.client.post("/api/v1/progress/modules/1/assessments/retry/")
        pass_res = self.client.post(
            "/api/v1/progress/modules/1/assessments/submit/",
            {"score": 88, "critical_failure": False},
            format="json",
        ).json()
        self.assertTrue(pass_res["passed"])
        self.assertEqual(pass_res["attempt_number"], 3)

        # Historical attempts are preserved
        attempts = self.client.get("/api/v1/progress/modules/1/assessments/attempts/").json()["attempts"]
        self.assertEqual(len(attempts), 3)
        self.assertEqual([a["result"]["final_score"] for a in attempts], [65.0, 85.0, 88.0])

    def test_completing_module_01_unlocks_module_02_and_resumes_after_relogin(self):
        # Complete first 3 steps, then logout and login again
        for step_key, _ in LEARNING_STEP_SEQUENCE[:3]:
            self.client.post(
                f"/api/v1/progress/modules/1/steps/{step_key}/complete/",
                {},
                format="json",
            )

        login_res = self.client.post(
            "/api/v1/auth/login/",
            {"email": "karan@example.com", "password": "StrongPassword#2026"},
            format="json",
        ).json()
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login_res['tokens']['access']}")

        step_res = self.client.get("/api/v1/progress/modules/1/current-step/").json()
        self.assertEqual(step_res["current_step"], "guided_practice")

        # Complete remaining steps + pass assessment
        for step_key, _ in LEARNING_STEP_SEQUENCE[3:7]:
            self.client.post(
                f"/api/v1/progress/modules/1/steps/{step_key}/complete/",
                {},
                format="json",
            )
        self.client.post("/api/v1/progress/modules/1/assessments/start/")
        self.client.post(
            "/api/v1/progress/modules/1/assessments/submit/",
            {"score": 90},
            format="json",
        )

        # Complete Module 01 -> unlocks Module 02
        overview = self.client.post("/api/v1/progress/modules/1/complete/").json()
        self.assertEqual(overview["current_module_number"], 2)
        self.assertEqual(overview["completed_modules_count"], 1)
        self.assertTrue(overview["modules"][1]["is_unlocked"])

        # Completed Module 01 remains accessible in read-only mode
        m1_revisit = self.client.get("/api/v1/progress/modules/1/")
        self.assertEqual(m1_revisit.status_code, 200)
        self.assertTrue(m1_revisit.json()["is_read_only"])
