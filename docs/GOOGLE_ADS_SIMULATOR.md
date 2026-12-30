# GOOGLE ADS SEARCH CAMPAIGN SIMULATOR

## 1. Educational Boundaries
- **No Real Ad Account or Spend:** Strictly an educational sandbox using fictional campaign data and deterministic simulation formulas.
- **V1 Scope:** Search campaigns are fully operational. Display, Video, Shopping, App, and Performance Max are labeled as educational concepts / future functionality and blocked from V1 submission.
- **All Estimates Labeled Simulated:** Results explicitly carry `is_simulated: True` and a simulation disclaimer.

## 2. 11-Step Guided Workflow (`GoogleAdsSimulatorPage.tsx`)
1. Campaign Objective (`leads`, `sales`, `website_traffic`, `brand_awareness`)
2. Campaign Settings (name, practice brand, campaign type, landing page URL)
3. Location & Language
4. Budget (`> 0`), Duration (`1–365` days), Bidding Strategy & Conversion Goal
5. Ad Groups (`>= 1` group)
6. Keywords (`>= 1` keyword per group with `broad`, `phrase`, `exact` match types)
7. Negative Keywords
8. Responsive Search Ad (`>= 3` headlines ≤ 30 chars, `>= 2` descriptions ≤ 90 chars)
9. Ad Assets (Sitelinks & Callouts)
10. Review Campaign (with quick-jump edit buttons)
11. Submit Campaign & View Simulated Results (Impressions, Clicks, CTR, Avg CPC, Conversions, CPA, Quality Score, Recharts chart)

## 3. Backend APIs (`/api/v1/simulators/google-ads/`)
- `GET /draft/` — Retrieve or initialize `SimulatorSession` pre-filled with Practice Brand context.
- `PUT /draft/` — Auto-save step progress and configuration.
- `POST /validate/` — Server-side completeness check.
- `POST /submit/` — Server-side validation, deterministic simulation run, and `SimulatorResult` persistence.
