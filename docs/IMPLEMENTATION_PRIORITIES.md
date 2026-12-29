# IMPLEMENTATION PRIORITIES — PHASED ROADMAP (V1 → V3)

This document classifies all platform features into **4 release milestones** aligned with the curriculum structure and technical dependencies.

---

## Release Overview

| Version | Focus | Curriculum Coverage | Core Milestone |
|---|---|---|---|
| **V1** | Core Platform & First Functional Simulator | Platform Shell + Modules 01–02 (with M01–05 submission support) | Sequential LMS, Practice Brand Engine, Assessment/Mastery Gate, and **Landing Page Audit & Wireframe Simulator (M02)**. |
| **V1.1** | Additional Digital Marketing Simulators | Modules 03–09 (Phase 1 Complete) | SEO/SERP, Content/Social Calendars, Google Ads, Meta Ads, Email/WhatsApp Journey, and GA4 Analytics Sandbox. |
| **V2** | AI & Agent Learning | Modules 10–17 (Phases 2 & 3 Complete) | Multi-Model AI Lab, Prompt Lab, Agent Blueprint, Manual Runner, Workflow Automation Canvas, Analytics Agent, CRM/Lead Scoring, and Security/HITL Lab. |
| **V3** | Final Capstone & Portfolio | Module 18 (Phase 4 Complete) | Capstone Assembler, Demo/Presentation Submission, Public Portfolio Case Study Generator, and Instructor Capstone Review. |

---

## V1: Core Platform & First Functional Simulator

**Goal:** Launch a working, strictly sequential learning platform where a student can register, log in, set up their Practice Brand, complete lessons, use the first interactive simulator, pass mastery checks, and unlock subsequent modules.

### Included Features
- **Student & LMS Core:**
  - Registration, Login, Session Persistence.
  - Linear Student Dashboard (no module-selection screen; locked/active/completed stepper).
  - Sequential Progression Engine (strict `N → N+1` unlock gate).
  - Interactive Lesson Reader (Goal, Concepts, Real-World Examples, AI Connection, Key Takeaways).
  - Practice Brand Profile Manager (created in M01, persisted globally).
  - Deliverable Workspace, Auto-Save, and Course Completion Checklist.
- **First Functional Simulator (Module 02):**
  - **Landing Page Audit & Wireframe Simulator:** 5-criteria audit scorecard + PageSpeed score capture + interactive landing page wireframe & copy builder (headline, 3 benefits, testimonial, CTA, 3-field form) + CRO friction checks.
- **Assessment & Mastery Core:**
  - Concept Knowledge Quizzes (MCQs with explanations).
  - Automated Constraint Validators (e.g., form field count, required sections).
  - Basic Rubric Evaluation & Mastery Gate Controller.
- **Minimal Admin:**
  - Curriculum Content CMS (JSON/Markdown loader) & basic student progress view.

---

## V1.1: Additional Digital Marketing Simulators (Modules 03–09)

**Goal:** Complete **Phase 1 (Master Digital Marketing)** with dedicated, domain-accurate interactive simulators for every marketing channel and analytics.

### Included Features
- **SEO & SERP Simulator (M03):** 15-keyword intent/length table, live Google SERP snippet preview (60/155 char limits), AEO FAQ (40–50 word) validator.
- **Content Calendar & Lead Magnet Studio (M04):** 4-week TOFU/MOFU/BOFU calendar, 400–600 word blog editor, 1-page lead magnet builder, 3-format repurposing mapper.
- **Social Media Calendar & Reel Script Simulator (M05):** 2-week (≥8 post) calendar, 4-pillar tagger, 30s reel script + 3s hook check, micro-influencer tracker, 3 reply templates.
- **Google Ads Search Campaign Simulator (M06):** `Campaign → 3 Ad Groups → Keywords/Negatives`, RSA builder (30/90 char limits), sitelinks/callouts, CPC/CVR/CPL forecaster.
- **Meta Ads Campaign Simulator (M07):** Objective selector, 3-tier Ad Sets (Cold/Lookalike/Retargeting), `₹15,000` budget splitter, 1:1 & 9:16 creative previews, single-variable A/B test validator, weekly KPI diagnostics.
- **Email & WhatsApp Journey Simulator (M08):** 5-email drip timeline, mobile email preview, 3 segments, WhatsApp greeting/away/3 quick replies with opt-in checks.
- **GA4 Analytics Sandbox (M09):** Mock GA4 property (28-day metrics, channels, landing pages, mobile vs desktop, funnels), UTM URL builder, automated ROAS/ROI math verifier.
- **Analytics & Rubric Expansion:** Simulator telemetry and channel-specific automated math/constraint validators.

---

## V2: AI & Agent Learning (Modules 10–17)

**Goal:** Deliver **Phase 2 (Understand & Apply AI)** and **Phase 3 (Learn AI Agents for Marketing)** with safe, quota-controlled AI sandboxes, workflow automation, CRM, and security governance.

### Included Features
- **AI Fundamentals & Prompting:**
  - **Multi-Model AI Comparison & Fact-Check Lab (M10):** Side-by-side LLM comparison, multimodal image critique, fact-check log, 5 Responsible AI rules builder.
  - **Prompt Engineering Lab (M11):** `Role + Task + Context + Format + Constraints` editor, Practice Brand context injector, few-shot slots, JSON/CSV/Table output parser, reusable Prompt Library.
- **Agent Design & Simulation:**
  - **Agent Blueprint & Flowchart Designer (M12):** 9-component AI Agent Design Card, IF/ELSE flowchart builder, "never do" rules, HITL gate markers.
  - **Manual Agent Simulation Runner (M13):** Step-by-step execution runner for 2 marketing agent roles using real data + saved prompt instructions + recommendation reports.
- **Workflow Automation & Specialized Agents:**
  - **No-Code Workflow Automation Canvas (M14):** Visual `Trigger → Conditions → Actions` builder (Form/Schedule/Webhook triggers, AI classification, `Status = Approved` HITL board, error-handling fallback simulator, 5-lead test runner).
  - **Analytics Agent & Verification Lab (M15):** 8-week multi-channel sheet, 5 KPI targets/thresholds, AI report generator, mandatory 5-number manual audit/correction flow.
  - **CRM & Lead Management Simulator (M16):** 10-field CRM, positive/negative scoring engine, 10-lead AI BANT qualifier, 3 segment follow-ups, sales handoff queue, customer journey map.
- **Security & Governance:**
  - **AI Agent Security & Attack Simulator (M17):** PII inventory, least-privilege permissions matrix, Low/Med/High risk HITL rules, simulated prompt-injection test payloads, cost/action limits, execution logs, Emergency Stop switch.
- **AI Platform Controls:**
  - AI-assisted open-ended rubric grading + Admin AI Quota & Cost Governance Console.

---

## V3: Final Capstone & Portfolio (Module 18)

**Goal:** Deliver **Phase 4 (Build Your Capstone)**, turning 17 modules of cumulative work into a verified, employer-ready portfolio project.

### Included Features
- **Capstone Assembler (M18):** Auto-imports Practice Brand Profile and all mastered artifacts from M01–M17 into a unified Capstone Dossier.
- **Demo & Presentation Workspace:** Upload/link 2–3 min AI workflow demo video and 10–15 min business-value presentation deck.
- **Public Portfolio Case Study Generator:** Generates a shareable public URL (`Problem → Approach → Deliverables → AI Workflow → Results → Learnings`) + downloadable PDF case study pack.
- **Instructor Capstone Review & Completion:** Instructor review/override queue for final Capstone rubric sign-off, 18-item Course Completion Checklist verification, and optional completion certificate (pending open requirement confirmation).

---

## Dependency Summary
```
V1 (Core LMS + Practice Brand + Mastery Gate + M02 Simulator)
  └──▶ V1.1 (M03–M09 Channel & GA4 Simulators)
         └──▶ V2 (M10–M17 AI Labs, Agent Builder, Workflow Canvas, CRM, Security)
                └──▶ V3 (M18 Capstone Assembler & Public Portfolio)
```
