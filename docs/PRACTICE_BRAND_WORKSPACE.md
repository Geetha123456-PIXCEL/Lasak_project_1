# PRACTICE BRAND AND PROJECT WORKSPACE

## 1. Practice Brand (`apps.students.brand_service.PracticeBrandService`)
Each student configures one `PracticeBrand` (fictional business, own idea, or platform sample business — zero real customer PII required) and carries it across Modules 01–18.
- `GET /api/v1/students/practice-brand/` — Fetch student's Practice Brand.
- `PUT /api/v1/students/practice-brand/` — Create/update Practice Brand.
- `GET /api/v1/students/practice-brand/samples/` — List 3 curated sample businesses.
- `GET /api/v1/students/practice-brand/reuse/?module={number}` — Return brand context and prior submitted deliverables for cross-module reuse.

## 2. Reusable Project Workspace & Deliverables (`apps.submissions.services.SubmissionService`)
13 structured sections mapped to Modules 01–18 (`marketing_strategy`, `customer_persona`, `competitor_research`, `website_audit`, `seo_research`, `content_plan`, `social_media_plan`, `google_ads_campaign`, `meta_ads_campaign`, `lead_nurturing`, `marketing_analytics`, `ai_agent_workflows`, `final_capstone`).
- **Immutability & Versioning:** Editing `PracticeBrand` never overwrites previously submitted `StudentSubmission` versions. Revisions create `version + 1`.
- **Attachment Validation:** Enforces allowed MIME types (`PDF`, `PNG`, `JPEG`, `CSV`, `DOCX`) and `10 MB` max file size.
- **Privacy & Access Control:** Students can only view/edit their own brand and submissions; instructors/admins may review submitted work.

## 3. Frontend Pages
- `/brand` ([PracticeBrandPage.tsx](file:///c:/Users/sanje/OneDrive/Dokumen/Project/project%201/digital-marketing-agent-platform/frontend/src/features/brand/PracticeBrandPage.tsx))
- `/workspace` ([ProjectWorkspacePage.tsx](file:///c:/Users/sanje/OneDrive/Dokumen/Project/project%201/digital-marketing-agent-platform/frontend/src/features/submissions/ProjectWorkspacePage.tsx))
