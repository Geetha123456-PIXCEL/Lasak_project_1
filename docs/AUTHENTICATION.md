# AUTHENTICATION & STUDENT ACCOUNT MANAGEMENT

## 1. Backend Architecture (`apps.accounts`)
- **Model:** Custom `accounts.User` (`USERNAME_FIELD = "email"`, UUID PK, Django PBKDF2 password hashing).
- **Tokens:** `djangorestframework-simplejwt` with `rest_framework_simplejwt.token_blacklist`.
  - Access token lifetime: `JWT_ACCESS_TOKEN_MINUTES` (default `30`).
  - Refresh token lifetime: `JWT_REFRESH_TOKEN_DAYS` (default `7`), rotated and blacklisted on refresh/logout.
- **Service Layer (`apps/accounts/services.py`):**
  - `AuthService.register_student`: Validates email uniqueness, hashes password, creates `User` (`role="student"`) + `StudentProfile` (`onboarding_completed=False`) + `AuditLog`.
  - `AuthService.login_student`: Verifies credentials without leaking account existence (`"Invalid email or password."`).
  - `AuthService.logout_student`: Blacklists the refresh token.
  - `AuthService.update_student_profile`: Permits `first_name`, `last_name`, `profile_image`, `learning_preferences`, `profile_info`, `onboarding_completed`; blocks `role`, `is_staff`, `is_superuser`, `is_active`.
  - `AuthService.change_password`: Verifies `current_password` before hashing `new_password`.

## 2. API Endpoints (`/api/v1/auth/`)
| Method | Endpoint | Auth | Purpose |
|---|---|---|---|
| `POST` | `/api/v1/auth/register/` | Public | Register student, return `{user, profile, tokens}` |
| `POST` | `/api/v1/auth/login/` | Public | Authenticate email/password, return `{user, profile, tokens}` |
| `POST` | `/api/v1/auth/token/refresh/` | Public | Refresh expired access token using refresh token |
| `POST` | `/api/v1/auth/logout/` | Bearer JWT | Blacklist refresh token |
| `GET, PATCH` | `/api/v1/auth/me/` | Bearer JWT | Retrieve or update permitted profile fields |
| `POST` | `/api/v1/auth/change-password/` | Bearer JWT | Verify current password and set new password |

*Interactive OpenAPI documentation is available at `/api/docs/` (`drf-spectacular`).*

## 3. Frontend Architecture (`src/features/auth/`, `src/app/AuthContext.tsx`)
- **Central Auth State (`AuthProvider`):** Manages `user`, `profile`, `isAuthenticated`, `isLoading`, `register`, `login`, `logout`, `updateProfile`.
- **Automatic Refresh (`src/services/apiClient.ts`):** Attaches `Bearer <access>` to protected requests; on `401`, calls `/auth/token/refresh/` once, retries the request, or clears session and redirects to `/login` on failure.
- **Route Guards (`AuthRouteGuards.tsx`):** `ProtectedRoute` redirects unauthenticated users to `/login`; `PublicOnlyRoute` redirects authenticated users to `/dashboard`.
- **Screens:** `/register` → `/onboarding` → `/dashboard`, `/login`, `/forgot-password` (unavailable-email-service notice), and `/profile`.
