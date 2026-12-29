from django.contrib.auth import get_user_model
from django.test import TestCase
from rest_framework.test import APIClient

User = get_user_model()


class AuthenticationAPITests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.register_url = "/api/v1/auth/register/"
        self.login_url = "/api/v1/auth/login/"
        self.logout_url = "/api/v1/auth/logout/"
        self.refresh_url = "/api/v1/auth/token/refresh/"
        self.me_url = "/api/v1/auth/me/"
        self.change_pw_url = "/api/v1/auth/change-password/"
        self.valid_payload = {
            "full_name": "Priya Sharma",
            "email": "priya@example.com",
            "password": "StrongPassword#2026",
            "password_confirm": "StrongPassword#2026",
        }

    def test_successful_registration_hashes_password_and_returns_tokens(self):
        res = self.client.post(self.register_url, self.valid_payload, format="json")
        self.assertEqual(res.status_code, 201)
        data = res.json()
        self.assertEqual(data["user"]["email"], "priya@example.com")
        self.assertEqual(data["user"]["role"], "student")
        self.assertFalse(data["profile"]["onboarding_completed"])
        self.assertIn("access", data["tokens"])
        self.assertIn("refresh", data["tokens"])

        user = User.objects.get(email="priya@example.com")
        self.assertNotEqual(user.password, self.valid_payload["password"])
        self.assertTrue(user.check_password(self.valid_payload["password"]))

    def test_duplicate_email_rejection(self):
        self.client.post(self.register_url, self.valid_payload, format="json")
        res = self.client.post(self.register_url, self.valid_payload, format="json")
        self.assertEqual(res.status_code, 400)
        self.assertIn("email", res.json())

    def test_invalid_and_mismatched_password_rejection(self):
        weak = {**self.valid_payload, "password": "123", "password_confirm": "123"}
        res_weak = self.client.post(self.register_url, weak, format="json")
        self.assertEqual(res_weak.status_code, 400)

        mismatch = {**self.valid_payload, "password_confirm": "DifferentPass#2026"}
        res_mismatch = self.client.post(self.register_url, mismatch, format="json")
        self.assertEqual(res_mismatch.status_code, 400)
        self.assertIn("password_confirm", res_mismatch.json())

    def test_successful_login_and_incorrect_credentials(self):
        self.client.post(self.register_url, self.valid_payload, format="json")

        res_ok = self.client.post(
            self.login_url,
            {"email": "priya@example.com", "password": "StrongPassword#2026"},
            format="json",
        )
        self.assertEqual(res_ok.status_code, 200)
        self.assertIn("access", res_ok.json()["tokens"])

        res_bad = self.client.post(
            self.login_url,
            {"email": "priya@example.com", "password": "WrongPassword"},
            format="json",
        )
        self.assertEqual(res_bad.status_code, 401)
        self.assertEqual(res_bad.json()["detail"], "Invalid email or password.")

    def test_protected_endpoint_access_and_token_refresh(self):
        res_unauth = self.client.get(self.me_url)
        self.assertEqual(res_unauth.status_code, 401)

        reg = self.client.post(self.register_url, self.valid_payload, format="json").json()
        access = reg["tokens"]["access"]
        refresh = reg["tokens"]["refresh"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        res_me = self.client.get(self.me_url)
        self.assertEqual(res_me.status_code, 200)
        self.assertEqual(res_me.json()["user"]["email"], "priya@example.com")

        res_refresh = self.client.post(self.refresh_url, {"refresh": refresh}, format="json")
        self.assertEqual(res_refresh.status_code, 200)
        self.assertIn("access", res_refresh.json())

    def test_logout_blacklists_refresh_token(self):
        reg = self.client.post(self.register_url, self.valid_payload, format="json").json()
        access = reg["tokens"]["access"]
        refresh = reg["tokens"]["refresh"]

        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")
        res_logout = self.client.post(self.logout_url, {"refresh": refresh}, format="json")
        self.assertEqual(res_logout.status_code, 200)

        res_refresh = self.client.post(self.refresh_url, {"refresh": refresh}, format="json")
        self.assertEqual(res_refresh.status_code, 401)

    def test_profile_update_permissions_and_change_password(self):
        reg = self.client.post(self.register_url, self.valid_payload, format="json").json()
        access = reg["tokens"]["access"]
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

        # Permitted update
        res_patch = self.client.patch(
            self.me_url,
            {
                "first_name": "Priya",
                "last_name": "Nair",
                "learning_preferences": {"pace": "evening"},
                "onboarding_completed": True,
            },
            format="json",
        )
        self.assertEqual(res_patch.status_code, 200)
        self.assertEqual(res_patch.json()["user"]["last_name"], "Nair")
        self.assertTrue(res_patch.json()["profile"]["onboarding_completed"])

        # Role escalation rejected
        res_esc = self.client.patch(self.me_url, {"role": "admin"}, format="json")
        self.assertEqual(res_esc.status_code, 400)
        self.assertIn("role", res_esc.json())

        # Wrong current password rejected
        res_pw_bad = self.client.post(
            self.change_pw_url,
            {
                "current_password": "WrongPassword",
                "new_password": "NewStrongPassword#2026",
                "new_password_confirm": "NewStrongPassword#2026",
            },
            format="json",
        )
        self.assertEqual(res_pw_bad.status_code, 400)

        # Valid password change succeeds
        res_pw_ok = self.client.post(
            self.change_pw_url,
            {
                "current_password": "StrongPassword#2026",
                "new_password": "NewStrongPassword#2026",
                "new_password_confirm": "NewStrongPassword#2026",
            },
            format="json",
        )
        self.assertEqual(res_pw_ok.status_code, 200)
