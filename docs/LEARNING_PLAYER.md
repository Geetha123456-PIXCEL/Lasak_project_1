# INTERACTIVE LEARNING CONTENT PLAYER

## 1. Architecture & Backend Contract
- **Backend Endpoint:** `GET /api/v1/learning/modules/{number}/player/` (`apps.learning.views.LearningPlayerView`)
- **Mid-Step Save Endpoint:** `PUT /api/v1/learning/modules/{number}/steps/{step_type}/save/` (`apps.learning.views.SaveStepProgressView`)
- **Step Completion Endpoint:** `POST /api/v1/progress/modules/{number}/steps/{step_type}/complete/`
- Content is stored in `curriculum.LearningUnit.content_blocks` and `interactive_config` (no hardcoded lesson data in React).

## 2. Supported Content Block Types (`ContentRenderer.tsx`)
1. `text` — Plain explanatory paragraphs
2. `heading` — Level 2 & 3 headings
3. `bullets` — Bulleted lists
4. `numbered` — Numbered instructions
5. `image` — Images/diagrams with `alt` and optional `caption`
6. `video` — Approved video embeds only (`youtube.com/embed/`, `youtube-nocookie.com/embed/`, `player.vimeo.com/video/`)
7. `info_card` — Highlighted information cards
8. `industry_example` — Real-World Business Example cards
9. `comparison_table` — Structured comparison tables
10. `key_takeaways` — Key takeaways summary card
11. `terminology` — Term & definition list
12. `callout` — Warning and tip callouts (`Alert`)

Plus an optional collapsible **Guided Learning Guide** (`guided_prompts`).

## 3. Supported Interactive Activities (`InteractiveActivities.tsx`)
1. `reveal_card` — Reveal-answer cards
2. `explore_diagram` — Click-to-explore diagram nodes
3. `walkthrough` — Step-by-step interactive walkthroughs
4. `scenario_question` — Scenario-based MCQs with explanations
5. `knowledge_check` — Concept knowledge checks
6. `matching` — Term-to-definition matching
7. `sorting` — Sequence sorting with up/down accessible buttons
8. `short_response` — Persisted written responses

## 4. Accessibility & Navigation
- Sequential step sidebar with `aria-current="step"`, focus rings, and locked-step enforcement.
- Previous / Complete & Next controls, Save Progress button, and Exit Learning action.
- Restores `current_step` and `activity_state` across page refreshes and re-logins.
