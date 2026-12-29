# AI ARCHITECTURE — PROVIDER ABSTRACTION & GOVERNANCE

## 1. Core Security & Pedagogical Rules
1. **Backend-Only API Keys:** OpenAI, Anthropic, and Google Gemini keys are stored exclusively in Django environment secrets (`ai_services`). The React frontend never sees or handles provider keys.
2. **AI Is Advisory, Never Authoritative:** AI features can generate drafts, compare models (M10), run prompt templates (M11), simulate agent steps (M12–M16), and provide *advisory* rubric feedback. **AI never sets official passing grades or unlocks modules.** Official progression is controlled strictly by `EvaluationService` + `ProgressionService` (deterministic checks and/or human instructor review).
3. **Cost & Abuse Governance:** Every AI call passes through `QuotaService` before hitting an external LLM.

---

## 2. AI Provider Abstraction Layer (`ai_services`)

```mermaid
flowchart TB
    FE["Frontend (Prompt Lab / Model Compare / Agent Runner)"]
    API["DRF AIView"]
    Gateway["AIGatewayService"]
    Quota["QuotaService (Token & Rate Limits)"]
    Sanitizer["PII & Prompt-Injection Guard"]
    Factory["AIProviderFactory"]

    subgraph Providers["Provider Adapters (Backend-Only Keys)"]
        OpenAI["OpenAIAdapter"]
        Anthropic["AnthropicAdapter"]
        Gemini["GeminiAdapter"]
        Mock["MockDeterministicAdapter (Dev / Fallback)"]
    end

    Log["AIInteraction Ledger (PostgreSQL)"]

    FE -->|"JWT + Request"| API --> Gateway
    Gateway --> Quota
    Gateway --> Sanitizer
    Sanitizer --> Factory
    Factory --> OpenAI
    Factory --> Anthropic
    Factory --> Gemini
    Factory --> Mock
    Gateway -->|"Tokens, Cost, Prompt, Response"| Log
```

### Key Components
- **`BaseAIProvider` (Interface):** Defines a uniform `generate(system_prompt, user_prompt, response_format, max_tokens, temperature)` method returning a normalized `AIResponse(text, tokens_in, tokens_out, latency_ms, model_used)`.
- **`ProviderRegistry`:** Maps logical model tiers (`fast_text`, `reasoning`, `multimodal`) to configured providers (OpenAI, Anthropic, Gemini) or `MockDeterministicAdapter` for offline testing/CI.
- **`QuotaService`:** Enforces per-student daily/monthly token caps and per-minute rate limits; logs every call to `AIInteraction`.
- **`PIISanitizer & Guardrails`:** Strips accidental sensitive patterns (if flagged) and wraps external/untrusted content in explicit data delimiters to demonstrate Module 17 prompt-injection defenses.

---

## 3. Separation of AI vs. Official Progression

| Use Case | Role of AI (`ai_services`) | Role of Authoritative Backend (`assessments` / `progress`) |
|---|---|---|
| **M10 Model Comparison** | Returns outputs from 2+ models side-by-side. | Student's fact-check & Responsible AI submission is checked by quiz + rubric. |
| **M11 Prompt Lab** | Executes student's structured prompt with Practice Brand context. | Deterministic validator checks 5-part formula presence & output format (JSON/table). |
| **M12–M16 Agent & Workflow Labs** | Executes sandboxed LLM classification/summarization nodes. | Workflow engine checks `Status = Approved` HITL gate, error fallback, and test logs. |
| **Open-Ended Rubric Advisor** | Generates *advisory* strengths/gaps suggestions (`ai_advisory_notes`). | `EvaluationService` enforces deterministic rules; Instructor has final override authority. |
| **M17 Security Lab** | Runs simulated prompt-injection test payloads against student's agent config. | Deterministic security matrix checks least-privilege, HITL on high-risk actions, and Emergency Stop. |
