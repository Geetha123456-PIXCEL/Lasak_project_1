from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

User = get_user_model()


class PracticeBrandAndWorkspaceTests(TestCase):
    def setUp(self):
        self.client_a = APIClient()
        reg_a = self.client_a.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Ananya Iyer",
                "email": "ananya@example.com",
                "password": "StrongPassword#2026",
                "password_confirm": "StrongPassword#2026",
            },
            format="json",
        ).json()
        self.client_a.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_a['tokens']['access']}")

        self.client_b = APIClient()
        reg_b = self.client_b.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Rahul Verma",
                "email": "rahul@example.com",
                "password": "StrongPassword#2026",
                "password_confirm": "StrongPassword#2026",
            },
            format="json",
        ).json()
        self.client_b.credentials(HTTP_AUTHORIZATION=f"Bearer {reg_b['tokens']['access']}")

    def test_brand_creation_samples_editing_and_data_reuse(self):
        # Fetch platform samples
        samples = self.client_a.get("/api/v1/students/practice-brand/samples/").json()["samples"]
        self.assertGreaterEqual(len(samples), 3)

        # Create brand
        res = self.client_a.put(
            "/api/v1/students/practice-brand/",
            {
                "brand_name": "BrewBox Filter Cafe",
                "brand_source": "platform_sample",
                "business_type": "Local B2C Cafe",
                "industry": "Food & Beverage",
                "product_or_service": "Filter coffee & cold brews",
                "business_description": "Specialty coffee corner for remote workers.",
                "target_location": "Bengaluru",
                "target_audience": "Remote developers aged 22-35",
                "main_business_objective": "150 repeat orders/month",
            },
            format="json",
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["practice_brand"]["brand_name"], "BrewBox Filter Cafe")

        # Edit brand
        res_edit = self.client_a.put(
            "/api/v1/students/practice-brand/",
            {
                "brand_name": "BrewBox Roasters",
                "positioning_statement": "Quiet neighborhood coffee for focused work.",
            },
            format="json",
        )
        self.assertEqual(res_edit.status_code, 200)
        self.assertEqual(res_edit.json()["practice_brand"]["brand_name"], "BrewBox Roasters")

        # Cross-module reuse context
        reuse = self.client_a.get("/api/v1/students/practice-brand/reuse/?module=3").json()
        self.assertEqual(reuse["practice_brand"]["brand_name"], "BrewBox Roasters")
        self.assertEqual(reuse["practice_brand"]["target_audience"], "Remote developers aged 22-35")

    def test_project_saving_submission_attachment_validation_and_preservation(self):
        self.client_a.put(
            "/api/v1/students/practice-brand/",
            {"brand_name": "Original Brand Name"},
            format="json",
        )

        # Save draft
        draft = self.client_a.put(
            "/api/v1/submissions/modules/1/marketing_strategy/draft/",
            {"payload_json": {"brand_snapshot": "Original Brand Name", "goal": "60 leads"}},
            format="json",
        ).json()
        self.assertEqual(draft["status"], "draft")
        self.assertEqual(draft["version"], 1)

        # Invalid attachment MIME rejected
        bad_att = self.client_a.post(
            f"/api/v1/submissions/{draft['id']}/attachments/",
            {
                "file_name": "script.exe",
                "file_url": "https://example.com/script.exe",
                "mime_type": "application/x-msdownload",
                "file_size_bytes": 1024,
            },
            format="json",
        )
        self.assertEqual(bad_att.status_code, 400)

        # Valid attachment accepted
        good_att = self.client_a.post(
            f"/api/v1/submissions/{draft['id']}/attachments/",
            {
                "file_name": "strategy.pdf",
                "file_url": "https://example.com/strategy.pdf",
                "mime_type": "application/pdf",
                "file_size_bytes": 204800,
            },
            format="json",
        )
        self.assertEqual(good_att.status_code, 201)

        # Submit deliverable v1
        sub = self.client_a.post(
            "/api/v1/submissions/modules/1/marketing_strategy/submit/",
            {"payload_json": {"brand_snapshot": "Original Brand Name", "goal": "60 leads"}},
            format="json",
        ).json()
        self.assertEqual(sub["status"], "submitted")
        self.assertEqual(sub["version"], 1)

        # Edit Practice Brand -> earlier submitted deliverable must NOT be overwritten
        self.client_a.put(
            "/api/v1/students/practice-brand/",
            {"brand_name": "Renamed Brand After Submission"},
            format="json",
        )
        preserved = self.client_a.get(f"/api/v1/submissions/{sub['id']}/").json()
        self.assertEqual(preserved["payload_json"]["brand_snapshot"], "Original Brand Name")

        # Revision creates version 2 draft without touching version 1
        v2 = self.client_a.put(
            "/api/v1/submissions/modules/1/marketing_strategy/draft/",
            {"payload_json": {"brand_snapshot": "Renamed Brand After Submission", "goal": "80 leads"}},
            format="json",
        ).json()
        self.assertEqual(v2["version"], 2)

    def test_access_control_isolates_student_workspaces(self):
        self.client_a.put(
            "/api/v1/students/practice-brand/",
            {"brand_name": "Ananya Private Brand"},
            format="json",
        )
        sub_a = self.client_a.post(
            "/api/v1/submissions/modules/1/marketing_strategy/submit/",
            {"payload_json": {"secret": "Ananya work"}},
            format="json",
        ).json()

        # Student B has no access to Student A's brand or submission
        brand_b = self.client_b.get("/api/v1/students/practice-brand/").json()
        self.assertIsNone(brand_b["practice_brand"])
        self.assertEqual(self.client_b.get(f"/api/v1/submissions/{sub_a['id']}/").status_code, 403)
