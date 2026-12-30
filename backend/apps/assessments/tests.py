from django.test import TestCase
from rest_framework.test import APIClient

from apps.assessments.models import Assessment, AssessmentQuestion
from apps.curriculum.models import Module
from apps.progress.models import LEARNING_STEP_SEQUENCE, StudentModuleProgress


class AssessmentEngineAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        reg = self.client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Vikram Singh",
                "email": "vikram@example.com",
                "password": "StrongPassword#2026",
                "password_confirm": "StrongPassword#2026",
            },
            format="json",
        ).json()
        self.access = reg["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {self.access}")

        self.m1 = Module.objects.get(number=1)
        self.assessment = Assessment.objects.get(module=self.m1)
        self.assessment.max_attempts = 4
        self.assessment.save()

        self.q_single = AssessmentQuestion.objects.create(
            assessment=self.assessment,
            order_index=1,
            question_type=AssessmentQuestion.QuestionType.SINGLE_CHOICE,
            question_text="Which stage comes first?",
            options_json=["Awareness", "Conversion"],
            correct_indices_json=[0],
            marks=25,
            explanation="Awareness is the top of the funnel.",
        )
        self.q_multi = AssessmentQuestion.objects.create(
            assessment=self.assessment,
            order_index=2,
            question_type=AssessmentQuestion.QuestionType.MULTIPLE_CHOICE,
            question_text="Select digital channels:",
            options_json=["SEO", "Newspaper", "Email"],
            correct_indices_json=[0, 2],
            marks=25,
            explanation="SEO and Email are digital channels.",
        )
        self.q_tf = AssessmentQuestion.objects.create(
            assessment=self.assessment,
            order_index=3,
            question_type=AssessmentQuestion.QuestionType.TRUE_FALSE,
            question_text="SMART stands for Specific, Measurable, Achievable, Relevant, Time-bound.",
            options_json=["True", "False"],
            correct_indices_json=[0],
            marks=25,
        )
        self.q_short = AssessmentQuestion.objects.create(
            assessment=self.assessment,
            order_index=4,
            question_type=AssessmentQuestion.QuestionType.SHORT_ANSWER,
            question_text="Why use a buyer persona?",
            rubric_keywords_json=["audience", "message"],
            model_answer="Personas help tailor messages to your target audience.",
            marks=25,
        )

    def test_student_permission_restrictions_and_no_answer_key_leak(self):
        unauth = APIClient()
        self.assertEqual(unauth.get("/api/v1/assessments/modules/1/").status_code, 401)
        self.assertEqual(self.client.get("/api/v1/assessments/modules/2/").status_code, 403)

        detail = self.client.get("/api/v1/assessments/modules/1/").json()
        self.assertEqual(len(detail["questions"]), 4)
        self.assertNotIn("correct_indices_json", detail["questions"][0])

    def test_objective_and_short_answer_scoring_and_retakes(self):
        # Attempt 1: Incorrect answers -> fail
        self.client.post("/api/v1/assessments/modules/1/start/")
        res_fail = self.client.post(
            "/api/v1/assessments/modules/1/submit/",
            {
                "answers": [
                    {"question_id": str(self.q_single.id), "selected_indices": [1]},
                    {"question_id": str(self.q_multi.id), "selected_indices": [1]},
                    {"question_id": str(self.q_tf.id), "selected_indices": [1]},
                    {"question_id": str(self.q_short.id), "text_answer": ""},
                ]
            },
            format="json",
        ).json()
        self.assertFalse(res_fail["result"]["passed"])
        self.assertEqual(res_fail["result"]["final_score"], 0.0)

        # Attempt 2: All correct -> pass (100%)
        self.client.post("/api/v1/assessments/modules/1/start/")
        res_pass = self.client.post(
            "/api/v1/assessments/modules/1/submit/",
            {
                "answers": [
                    {"question_id": str(self.q_single.id), "selected_indices": [0]},
                    {"question_id": str(self.q_multi.id), "selected_indices": [0, 2]},
                    {"question_id": str(self.q_tf.id), "selected_indices": [0]},
                    {
                        "question_id": str(self.q_short.id),
                        "text_answer": "Tailor each marketing message to the target audience.",
                    },
                ]
            },
            format="json",
        ).json()
        self.assertTrue(res_pass["result"]["passed"])
        self.assertEqual(res_pass["result"]["final_score"], 100.0)

        # Historical attempts preserved
        detail = self.client.get("/api/v1/assessments/modules/1/").json()
        self.assertEqual(len(detail["attempts"]), 2)
        self.assertEqual(detail["remaining_attempts"], 2)

    def test_boundary_score_69_fails_and_70_passes_and_progression_unlocks(self):
        # Clear questions to test exact boundary & progression
        self.assessment.questions.all().delete()
        for step_key, _ in LEARNING_STEP_SEQUENCE[:7]:
            self.client.post(f"/api/v1/progress/modules/1/steps/{step_key}/complete/", {}, format="json")

        # Score 69 fails
        self.client.post("/api/v1/assessments/modules/1/start/")
        r69 = self.client.post(
            "/api/v1/assessments/modules/1/submit/",
            {"score": 69},
            format="json",
        ).json()
        self.assertFalse(r69["result"]["passed"])
        self.assertIn(self.client.post("/api/v1/progress/modules/1/complete/").status_code, (400, 403))

        # Score 70 passes
        self.client.post("/api/v1/assessments/modules/1/start/")
        r70 = self.client.post(
            "/api/v1/assessments/modules/1/submit/",
            {"score": 70},
            format="json",
        ).json()
        self.assertTrue(r70["result"]["passed"])

        overview = self.client.post("/api/v1/progress/modules/1/complete/").json()
        self.assertEqual(overview["current_module_number"], 2)

    def test_google_ads_module_06_weighted_rubric_and_critical_failure(self):
        # Unlock Module 06 for this student
        mp6 = StudentModuleProgress.objects.get(
            enrollment__student__user__email="vikram@example.com",
            module__number=6,
        )
        mp6.status = StudentModuleProgress.Status.IN_PROGRESS
        mp6.save()

        detail = self.client.get("/api/v1/assessments/modules/6/").json()
        weights = {c["code"]: c["weight"] for c in detail["criteria"]}
        self.assertEqual(sum(weights.values()), 100)
        self.assertEqual(weights["keywords_match_negatives"], 20)
        self.assertEqual(weights["conversion_tracking"], 10)

        # Critical failure: conversion_tracking = 0 even though total = 90/100
        self.client.post("/api/v1/assessments/modules/6/start/")
        crit_res = self.client.post(
            "/api/v1/assessments/modules/6/submit/",
            {
                "criterion_scores": {
                    "campaign_structure": 15,
                    "keywords_match_negatives": 20,
                    "rsa_relevance": 15,
                    "budget_bidding_estimates": 15,
                    "conversion_tracking": 0,
                    "simulated_outcome": 10,
                    "explanation_optimisation": 15,
                }
            },
            format="json",
        ).json()
        self.assertEqual(crit_res["result"]["final_score"], 90.0)
        self.assertTrue(crit_res["result"]["critical_failure"])
        self.assertFalse(crit_res["result"]["passed"])
        self.assertIn("Conversion tracking", crit_res["result"]["weak_criteria"])
        self.assertIn("Conversion Tracking", crit_res["result"]["recommended_topics"])

        # Passing rubric submission (85/100, conversion_tracking > 0)
        self.client.post("/api/v1/assessments/modules/6/start/")
        pass_res = self.client.post(
            "/api/v1/assessments/modules/6/submit/",
            {
                "criterion_scores": {
                    "campaign_structure": 12,
                    "keywords_match_negatives": 18,
                    "rsa_relevance": 13,
                    "budget_bidding_estimates": 12,
                    "conversion_tracking": 8,
                    "simulated_outcome": 9,
                    "explanation_optimisation": 13,
                }
            },
            format="json",
        ).json()
        self.assertEqual(pass_res["result"]["final_score"], 85.0)
        self.assertFalse(pass_res["result"]["critical_failure"])
        self.assertTrue(pass_res["result"]["passed"])
