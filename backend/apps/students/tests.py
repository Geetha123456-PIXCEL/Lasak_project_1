from django.test import TestCase
from rest_framework.test import APIClient

from apps.progress.models import LEARNING_STEP_SEQUENCE


class StudentDashboardAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        reg = self.client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Meera Joshi",
                "email": "meera@example.com",
                "password": "StrongPassword#2026",
                "password_confirm": "StrongPassword#2026",
            },
            format="json",
        ).json()
        self.access = reg["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")

    def test_newly_registered_student_with_no_previous_activity(self):
        res = self.client.get("/api/v1/students/dashboard/")
        self.assertEqual(res.status_code, 200)
        data = res.json()

        self.assertEqual(data["student"]["full_name"], "Meera Joshi")
        self.assertEqual(data["course_progress"]["completion_percentage"], 0)
        self.assertEqual(data["course_progress"]["current_module_number"], 1)
        self.assertEqual(data["course_progress"]["current_step"], "business_scenario")
        self.assertEqual(len(data["modules"]), 18)
        self.assertEqual(data["statistics"]["modules_completed"], 0)
        self.assertEqual(data["statistics"]["learning_steps_completed"], 0)
        self.assertEqual(data["statistics"]["assessments_attempted"], 0)
        self.assertIsNone(data["statistics"]["average_assessment_score"])
        self.assertIsNone(data["statistics"]["learning_streak_days"])
        self.assertEqual(data["recent_activity"], [])

    def test_student_with_partial_progress(self):
        for step_key, _ in LEARNING_STEP_SEQUENCE[:3]:
            self.client.post(
                f"/api/v1/progress/modules/1/steps/{step_key}/complete/",
                {},
                format="json",
            )

        data = self.client.get("/api/v1/students/dashboard/").json()
        self.assertEqual(data["course_progress"]["current_module_completed_steps"], 3)
        self.assertEqual(data["course_progress"]["current_step"], "guided_practice")
        self.assertEqual(data["statistics"]["learning_steps_completed"], 3)
        self.assertGreaterEqual(data["statistics"]["learning_streak_days"], 1)
        self.assertTrue(len(data["recent_activity"]) >= 3)

    def test_student_with_failed_assessment(self):
        for step_key, _ in LEARNING_STEP_SEQUENCE[:7]:
            self.client.post(
                f"/api/v1/progress/modules/1/steps/{step_key}/complete/",
                {},
                format="json",
            )
        self.client.post("/api/v1/progress/modules/1/assessments/start/")
        self.client.post(
            "/api/v1/progress/modules/1/assessments/submit/",
            {"score": 55},
            format="json",
        )

        data = self.client.get("/api/v1/students/dashboard/").json()
        self.assertEqual(data["course_progress"]["current_module_number"], 1)
        self.assertEqual(data["statistics"]["modules_completed"], 0)
        self.assertEqual(data["statistics"]["assessments_attempted"], 1)
        self.assertEqual(data["statistics"]["average_assessment_score"], 55.0)
        self.assertTrue(
            any(e["type"] == "assessment_completed" and "Needs Retry" in e["title"] for e in data["recent_activity"])
        )

    def test_student_with_completed_module(self):
        for step_key, _ in LEARNING_STEP_SEQUENCE[:7]:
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
        self.client.post("/api/v1/progress/modules/1/complete/")

        data = self.client.get("/api/v1/students/dashboard/").json()
        self.assertEqual(data["course_progress"]["completed_modules"], 1)
        self.assertEqual(data["course_progress"]["current_module_number"], 2)
        self.assertEqual(data["statistics"]["modules_completed"], 1)
        self.assertEqual(data["statistics"]["average_assessment_score"], 90.0)
        self.assertTrue(data["modules"][0]["is_completed"])
        self.assertTrue(data["modules"][1]["is_unlocked"])
