# SIMULATOR ARCHITECTURE — REUSABLE ENGINE

## 1. Design Goal
The platform hosts **10+ distinct simulators** across Modules 02–17 (Landing Page/CRO in V1; SEO/SERP, Content, Social, Google Ads, Meta Ads, Email/WhatsApp, GA4 in V1.1; CRM & Security in V2). Rather than building 10 isolated backends, all simulators plug into a **single reusable Simulator Engine** inside the `simulators` Django app.

---

## 2. The 8-Stage Simulator Pipeline

Every simulator implements a standard Python base interface (`BaseSimulatorHandler`) with 8 stages:

1. **Configuration (`SimulatorConfig`):**
   - Stored per module in PostgreSQL (`simulator_type`, `rules_json`, `defaults_json`).
   - Example: Google Ads config defines `monthly_budget: 20000`, `min_ad_groups: 3`, `max_headline_chars: 30`, `max_desc_chars: 90`.
2. **Input Validation (`validate_input`):**
   - Checks structural completeness and hard constraints (e.g., JSON schema, numeric ranges, character limits, budget sum ≤ cap).
   - Returns structured field-level errors without crashing the simulation.
3. **Business Rules (`evaluate_business_rules`):**
   - Applies domain marketing rules from the PDF curriculum (e.g., Landing Page form > 4 fields triggers friction warning; Meta Ads A/B test changing >1 variable fails single-variable rule; Google Ads missing negative keywords flags waste risk).
4. **Simulation Engine (`run_engine`):**
   - Executes deterministic marketing math or state transitions:
     - *M02 Landing Page:* Calculates estimated conversion lift from CTA clarity, form length, and mobile speed.
     - *M06 Google Ads:* Computes `Clicks = Budget ÷ CPC`, `Conversions = Clicks × CVR`, `CPL = Budget ÷ Conversions`.
     - *M09 GA4:* Computes `ROAS = Revenue ÷ Ad Spend` and `ROI = (Revenue - Total Cost) ÷ Total Cost × 100`.
     - *M16 CRM:* Executes positive/negative lead scoring rules and BANT qualification tags.
5. **Result Generation:**
   - Produces a standardized `SimulatorOutput` payload: `validation_errors`, `computed_metrics`, `rule_findings`, and `passed_rules (bool)`.
6. **Result Storage (`SimulatorSession` & `SimulatorOutput`):**
   - Every run is persisted with an incrementing `run_number` so students can iterate and compare runs (and Recharts can plot run-over-run improvements).
7. **Performance Analysis (`analyze_performance`):**
   - Generates human-readable diagnostics (e.g., *"High CTR but low CVR indicates a landing page speed/offer bottleneck"* or *"Mobile CVR is 0.9% vs Desktop 4.2%"*).
8. **Assessment Integration:**
   - `assessments.EvaluationService` reads the latest `SimulatorOutput.passed_rules` and `computed_metrics_json` for the student's `ModuleProgress` as a mandatory input to the module's Mastery Gate.

---

## 3. Reusable Simulator Architecture Diagram

```mermaid
flowchart LR
    Config["1. SimulatorConfig (DB JSONB)"] -->|"Loads rules & defaults"| Runner["SimulatorRunnerService"]
    Input["Student Input + PracticeBrand"] --> Runner

    subgraph Pipeline["BaseSimulatorHandler Pipeline"]
        Val["2. Input Validation"]
        Rules["3. Business Rules Check"]
        Engine["4. Simulation Engine (Math / State)"]
        Gen["5. Result Generation"]
        Perf["7. Performance Analysis"]
        Val --> Rules --> Engine --> Gen --> Perf
    end

    Runner --> Pipeline
    Perf --> Store["6. SimulatorOutput (PostgreSQL)"]
    Store -->|"passed_rules & metrics"| Assess["8. Assessment Integration (EvaluationService)"]
    Store -->|"JSON Metrics"| Charts["Frontend Recharts & UI"]
```

---

## 4. V1 → V2 Simulator Registry Mapping

| Version | Module | `simulator_type` | Key Deterministic Rules & Outputs |
|---|---|---|---|
| **V1** | M02 | `landing_page` | 5-criteria audit score, PageSpeed capture, ≤3-field form check, CTA & above-the-fold check |
| **V1.1** | M03 | `seo_serp` | 15 keywords + intent tags, title ≤60 chars, meta ≤155 chars, 3 FAQs (40–50 words) |
| **V1.1** | M04 | `content_calendar` | 4-week TOFU/MOFU/BOFU calendar, 400–600 word blog check, 3 repurpose formats |
| **V1.1** | M05 | `social_calendar` | ≥8 posts across 2 weeks, 4 pillars, 30s reel script with 3s hook |
| **V1.1** | M06 | `google_ads` | 3 ad groups, match types, 10 negatives, RSA 30/90 char limits, CPC/CPL math |
| **V1.1** | M07 | `meta_ads` | Objective, 3 ad sets (Cold/Lookalike/Retarget), ₹15k budget sum, 1-variable A/B test |
| **V1.1** | M08 | `email_whatsapp` | 5-email drip, 3 segments, WhatsApp opt-in & quick-reply checks |
| **V1.1** | M09 | `ga4_sandbox` | Mock GA4 drilldown, valid UTM builder, exact ROAS/ROI verification |
| **V2** | M16 | `crm_lead` | 10-field schema, ≥6 positive / ≥2 negative scoring rules, 10-lead BANT scoring |
| **V2** | M17 | `security_lab` | Least-privilege matrix, Low/Med/High HITL rules, prompt-injection & Emergency Stop test |
