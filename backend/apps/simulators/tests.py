from django.test import TestCase
from rest_framework.test import APIClient


class GoogleAdsSimulatorAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        reg = self.client.post(
            "/api/v1/auth/register/",
            {
                "full_name": "Siddharth Rao",
                "email": "siddharth@example.com",
                "password": "StrongPassword#2026",
                "password_confirm": "StrongPassword#2026",
            },
            format="json",
        ).json()
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {reg['tokens']['access']}")

        self.valid_campaign = {
            "current_step": 10,
            "objective": "leads",
            "campaign_name": "BrewBox Search Leads",
            "practice_brand_name": "BrewBox Cafe",
            "campaign_type": "search",
            "landing_page_url": "https://brewbox.example.com/offer",
            "target_location": "Bengaluru",
            "language": "English",
            "daily_budget": 500,
            "duration_days": 30,
            "bidding_strategy": "maximize_clicks",
            "conversion_goal": "lead_form_submit",
            "ad_groups": [
                {
                    "name": "Filter Coffee",
                    "keywords": [
                        {"text": "filter coffee cafe bengaluru", "match_type": "phrase"},
                        {"text": "specialty coffee near me", "match_type": "exact"},
                    ],
                }
            ],
            "negative_keywords": ["free", "jobs", "recipe"],
            "responsive_search_ads": [
                {
                    "headlines": [
                        "BrewBox Filter Coffee",
                        "Quiet Work Cafe Bengaluru",
                        "Free Study Pass Today",
                    ],
                    "descriptions": [
                        "Enjoy authentic filter coffee and fast Wi-Fi in Indiranagar.",
                        "Book your study corner pass today with 20% off your first cup.",
                    ],
                }
            ],
            "assets": {
                "sitelinks": ["Menu", "Study Pass"],
                "callouts": ["Free Wi-Fi", "Fresh Roast"],
            },
        }

    def test_draft_creation_save_and_resume(self):
        draft1 = self.client.get("/api/v1/simulators/google-ads/draft/").json()
        self.assertEqual(draft1["input_state"]["campaign_type"], "search")

        self.client.put(
            "/api/v1/simulators/google-ads/draft/",
            {"current_step": 3, "campaign_name": "Saved Draft Name", "objective": "leads"},
            format="json",
        )
        draft2 = self.client.get("/api/v1/simulators/google-ads/draft/").json()
        self.assertEqual(draft2["input_state"]["current_step"], 3)
        self.assertEqual(draft2["input_state"]["campaign_name"], "Saved Draft Name")

    def test_validation_rejects_missing_settings_invalid_budget_empty_ad_groups_and_missing_ads(self):
        # Empty draft submission fails
        res_empty = self.client.post("/api/v1/simulators/google-ads/submit/", {}, format="json")
        self.assertEqual(res_empty.status_code, 400)
        errs = res_empty.json()["validation_errors"]
        self.assertIn("objective", errs)
        self.assertIn("campaign_name", errs)
        self.assertIn("ad_groups", errs)
        self.assertIn("responsive_search_ads", errs)

        # Invalid budget & non-search campaign type
        bad_budget = {
            **self.valid_campaign,
            "daily_budget": -100,
            "campaign_type": "display",
            "ad_groups": [{"name": "Empty Group", "keywords": []}],
            "responsive_search_ads": [],
        }
        res_bad = self.client.post("/api/v1/simulators/google-ads/submit/", bad_budget, format="json")
        self.assertEqual(res_bad.status_code, 400)
        bad_errs = res_bad.json()["validation_errors"]
        self.assertIn("daily_budget", bad_errs)
        self.assertIn("campaign_type", bad_errs)
        self.assertIn("ad_group_1_keywords", bad_errs)
        self.assertIn("responsive_search_ads", bad_errs)

    def test_successful_search_campaign_submission_returns_simulated_results(self):
        res = self.client.post(
            "/api/v1/simulators/google-ads/submit/",
            self.valid_campaign,
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertTrue(data["passed_rules"])
        self.assertTrue(data["output_data"]["is_simulated"])
        self.assertEqual(data["output_data"]["summary"]["total_budget"], 15000.0)
        self.assertGreater(data["output_data"]["metrics"]["estimated_clicks"], 0)
        self.assertGreater(data["output_data"]["metrics"]["estimated_conversions"], 0)
