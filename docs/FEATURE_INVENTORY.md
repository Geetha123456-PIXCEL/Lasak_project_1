# FEATURE INVENTORY — DIGITAL MARKETING WITH AGENTIC AI PLATFORM

This document catalogs every platform feature across the **9 required categories**, explaining each feature's **purpose** and **how it works**.

---

## 1. Student Features

| Feature | Purpose | How It Works |
|---|---|---|
| **Registration & Authentication** | Securely onboard students and preserve their progress. | Email/password or OAuth sign-up, verification, login, and session persistence returning the student to their exact active module and draft state. |
| **Linear Student Dashboard** | Provide a distraction-free home showing current position without a module-selection screen. | Displays overall progress (`X / 18`), current Phase (1–4), a single primary CTA (`Continue Module N`), and read-only links to already-completed modules; future modules appear locked. |
| **Practice Brand Profile Manager** | Persist the student's Module 01 Practice Brand across all 18 modules. | Stores business overview, price range, buyer persona, positioning, SMART goals, and KPIs in a structured profile that auto-populates templates, simulators, and AI prompts in Modules 02–18. |
| **Interactive Lesson Reader** | Deliver plain-language PDF concepts in an engaging web format. | Renders each module's Goal, Concepts, Real-World Examples, AI Agent Connection, and Key Takeaways with collapsible examples and concept-check micro-interactions. |
| **Deliverable Workspace & Portfolio Vault** | Let students draft, save, submit, and revisit all 18 assignments. | Auto-saves structured inputs, uploaded files/screenshots, and simulator snapshots per module; organizes mastered deliverables into a searchable personal vault. |
| **Course Completion Checklist** | Track completion of all 18 mandatory hands-on tasks (PDF p. 100). | Mirrors the 18-item checklist, automatically checking off each module only after its submission, assessment, and mastery check pass. |

---

## 2. Learning Management Features

| Feature | Purpose | How It Works |
|---|---|---|
| **Sequential Progression Engine** | Enforce fixed-order learning (`M01 → M02 → ... → M18`) with zero skipping. | Server-side state machine tracks `current_module_id` and `mastered_modules`. API routes reject access to Module `N+1` until Module `N` reaches `MASTERED` status. |
| **Phase & Curriculum Roadmap** | Show students where they are in the 4-Phase journey without allowing random jumps. | Visualizes Phases 1–4 and Modules 01–18 as a locked/active/completed stepper; only completed and active modules are clickable. |
| **Module Content CMS** | Store and version lessons, real-world examples, prompts, and assignment instructions. | Structured JSON/Markdown curriculum store separating lesson text, simulator configs, quiz banks, and grading rubrics so content can be updated without code deploys. |
| **Auto-Save & Draft Recovery** | Prevent loss of student work during multi-step tasks. | Periodically persists form/simulator state to the backend and restores it on reload or re-login. |

---

## 3. Simulator Features

| Feature | Purpose | How It Works |
|---|---|---|
| **Landing Page Audit & Wireframe Simulator (M02)** | Practice CRO auditing and conversion-focused page design safely. | Side-by-side audit scorecard (5 criteria + PageSpeed input) and drag-and-drop/structured wireframe builder (headline, 3 benefits, testimonial, CTA, 3-field form) with mobile/desktop preview and friction warnings. |
| **SEO & SERP Snippet Simulator (M03)** | Practice keyword intent mapping, on-page SEO, and AEO/GEO structuring. | Structured 15-keyword table (auto-tagging intent & length), live Google SERP preview enforcing ≤60-char title and ≤155-char meta description, and 40–50 word AEO FAQ validator. |
| **Content Calendar & Lead Magnet Studio (M04)** | Practice TOFU/MOFU/BOFU editorial planning and blog/lead-magnet creation. | 4-week calendar grid with funnel/CTA validation, 400–600 word blog editor with live word counter, 1-page lead magnet template builder, and 3-format repurposing mapper. |
| **Social Media Calendar & Reel Script Simulator (M05)** | Practice multi-platform scheduling, hooks, and community replies. | Visual 2-week calendar (≥8 posts), 4-pillar tagger, 30-second reel script editor with 3-second hook timer/check, micro-influencer tracker, and reply template bank. |
| **Google Ads Search Campaign Simulator (M06)** | Teach PPC structure, match types, RSAs, and budget math without spending real money. | Enforces `Campaign → 3 Ad Groups → Keywords (Broad/"Phrase"/[Exact]) + Negatives`, validates RSA limits (10 headlines ≤30 chars, 4 descriptions ≤90 chars), renders ad preview with sitelinks/callouts, and computes simulated clicks, conversions, and CPL. |
| **Meta Ads Campaign Simulator (M07)** | Teach Meta Ads hierarchy, Cold/Lookalike/Retargeting audiences, creatives, and A/B testing. | Configures Objective, 3 Ad Sets, budget split (`₹15,000`), 1:1 & 9:16 creative previews, single-variable A/B test validator, and simulated Frequency/CTR/CPL diagnostic scenarios. |
| **Email & WhatsApp Journey Simulator (M08)** | Teach permission-based drip sequences and WhatsApp Business messaging. | 5-email drip timeline builder, mobile email preview, 3-segment personalization mapper, and WhatsApp chat preview (greeting, away, 3 quick replies) with opt-in compliance checks. |
| **GA4 & Marketing Analytics Sandbox (M09, M15)** | Let students inspect realistic GA4/multi-channel data and practice UTM & ROI/ROAS analysis. | Interactive mock GA4 property (Acquisition, Engagement, Landing Pages, Device breakdown, Funnel drop-offs) + UTM URL builder + automated ROAS/ROI math verifier. |
| **CRM & Lead Management Simulator (M16)** | Teach omnichannel lead capture, BANT qualification, scoring, and sales handoff. | 10-field CRM table, configurable positive/negative scoring engine, 10 sample leads with AI BANT scoring, segment follow-ups, handoff queue, and customer journey visualizer. |
| **AI Agent Security & Attack Simulator (M17)** | Teach PII hygiene, least privilege, hallucination grounding, and prompt-injection defense. | Interactive permissions matrix, risk-tier classifier (Low/Med/High), simulated prompt-injection test payloads, token/loop cost-limit tester, and Emergency Stop switch. |

---

## 4. Assessment Features

| Feature | Purpose | How It Works |
|---|---|---|
| **Concept Knowledge Quizzes** | Verify understanding of core concepts before unlocking the next module. | Module-specific scenario MCQs drawn from a question bank; provides immediate explanations for wrong answers. |
| **Automated Constraint & Math Validators** | Give instant, objective feedback on technical rules. | Checks character limits (SEO title/meta, Google RSA), word counts (M04 blog, M03 AEO FAQs), keyword/post counts, UTM syntax, and ROI/ROAS/CPL formulas. |
| **AI-Assisted Rubric Evaluator** | Evaluate open-ended deliverables (strategies, copy, agent instructions, security plans). | Evaluates student submissions against module-specific rubrics, returning structured pass/needs-revision feedback tied to specific missing criteria. |
| **Mastery Gate Controller** | Ensure students truly master Module `N` before seeing Module `N+1`. | Combines Quiz score + Deliverable validation/rubric pass; unlocks next module on pass or routes student to targeted remediation on fail. |

---

## 5. AI Features

| Feature | Purpose | How It Works |
|---|---|---|
| **Multi-Model AI Comparison & Fact-Check Lab (M10)** | Let students compare LLM strengths/weaknesses and practice hallucination auditing. | Runs the same prompt across 2+ model personas/endpoints side-by-side, supports multimodal image critique, and logs student fact-check verdicts against trusted sources. |
| **Prompt Engineering Lab (M11)** | Train students to write `Role + Task + Context + Format + Constraints` prompts. | Structured 5-part prompt editor, Practice Brand context injector, few-shot example slots, JSON/CSV/Table output formatter, and prompt library saver. |
| **AI Agent Blueprint & Sandbox (M12, M13)** | Let students design and manually test AI Agents before automating. | Visual Agent Design Card (LLM, instructions, 3 "never do" rules, memory, knowledge base, tools, trigger, IF/ELSE, HITL gate) + step-by-step manual simulation runner. |
| **AI Output Audit & Hallucination Checker (M15)** | Train students to verify AI-generated analytics reports against raw data. | Highlights numerical claims in AI-generated reports and requires the student to verify/correct ≥5 figures against the source sheet before passing. |

---

## 6. Automation Features

| Feature | Purpose | How It Works |
|---|---|---|
| **No-Code Workflow Automation Canvas (M14, M15, M16)** | Teach `Trigger → Conditions → Actions` automation without requiring paid external accounts. | Visual node builder supporting Form/Schedule/Webhook triggers, IF/ELSE routers, AI classification/summarization nodes, Email/WhatsApp/CRM/Sheet actions, and a `Status = Approved` HITL pause node. |
| **Human-in-the-Loop (HITL) Approval Queue** | Enforce safe human review for medium/high-risk agent actions. | Pauses simulated/live workflows at approval gates, presenting the drafted email/post/budget change with `Approve`, `Edit`, and `Reject` actions. |
| **Error-Handling & Fallback Simulator** | Teach resilient automation design. | Allows injecting simulated failures (expired API key, malformed AI JSON, timeout) to verify the student's fallback path, admin alert, and backup logging. |
| **Execution Logs, Cost Meter & Emergency Stop** | Teach operational monitoring and governance (M12, M17). | Records timestamped inputs, tool calls, token usage/cost, and errors; provides a working `Emergency Stop` toggle that immediately halts active agent workflows. |

---

## 7. Administrative Features

| Feature | Purpose | How It Works |
|---|---|---|
| **Cohort & Student Roster Management** | Manage enrolled students, cohorts, and access. | Create/invite students, assign cohorts, reset passwords, and inspect individual module states. |
| **Instructor Review & Override Queue** | Allow human instructors to review flagged submissions or Capstone projects. | Surfaces submissions needing human review (especially M18 Capstone), displays rubric scores, and lets instructors approve, request revision, or add comments. |
| **AI Quota & Cost Governance Console** | Prevent runaway LLM API costs across students. | Sets per-student daily/monthly token limits, model routing rules, and alerts for anomalous usage. |

---

## 8. Analytics Features

| Feature | Purpose | How It Works |
|---|---|---|
| **Student Progress & Bottleneck Dashboard** | Help admins/instructors see where students struggle. | Tracks completion rates per module, average time-on-module, quiz/rubric pass rates, and common failure points. |
| **Simulator & AI Usage Telemetry** | Monitor platform health and learning engagement. | Logs simulator runs, prompt iterations, workflow executions, and token consumption per module. |

---

## 9. Capstone Features (Module 18)

| Feature | Purpose | How It Works |
|---|---|---|
| **Capstone Assembler** | Automatically unify all work from Modules 01–17 into one cohesive project. | Pulls the Practice Brand Profile and mastered artifacts (Strategy, SEO, Content, Social, Google/Meta Ads, Email/WhatsApp, GA4, Agent Design, Workflow, Security Plan) into a structured Capstone Dossier. |
| **Workflow Demo & Presentation Submission** | Capture the 2–3 min workflow demo video and 10–15 min presentation deck. | Supports video/deck upload or external link submission, paired with a business-value checklist (time saved, response speed, ROI). |
| **Public Portfolio Case Study Generator** | Give students a recruiter- and client-ready portfolio link. | Formats the Capstone into the PDF's case study structure (`Problem → Approach → Deliverables → AI Workflow → Results → Learnings`) at a shareable public URL (plus PDF export). |
