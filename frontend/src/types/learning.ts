import type { ModuleDetail } from "./progress"

export type ContentBlock =
  | { type: "text"; body: string }
  | { type: "heading"; level: 2 | 3; text: string }
  | { type: "bullets"; title?: string; items: string[] }
  | { type: "numbered"; title?: string; items: string[] }
  | { type: "image"; src: string; alt: string; caption?: string }
  | { type: "video"; url: string; title: string }
  | { type: "info_card"; title: string; body: string }
  | { type: "industry_example"; title: string; scenario: string }
  | { type: "comparison_table"; headers: string[]; rows: string[][] }
  | { type: "key_takeaways"; items: string[] }
  | { type: "terminology"; items: { term: string; definition: string }[] }
  | { type: "callout"; variant: "warning" | "tip"; title: string; body: string }

export type InteractiveActivity =
  | { type: "reveal_card"; id: string; prompt: string; answer: string }
  | {
      type: "explore_diagram"
      id: string
      title: string
      nodes: { id: string; label: string; detail: string }[]
    }
  | { type: "walkthrough"; id: string; title: string; steps: string[] }
  | {
      type: "scenario_question"
      id: string
      scenario: string
      question: string
      options: string[]
      correctIndex: number
      explanation: string
    }
  | {
      type: "knowledge_check"
      id: string
      question: string
      options: string[]
      correctIndex: number
      explanation: string
    }
  | {
      type: "matching"
      id: string
      title: string
      pairs: { id: string; left: string; right: string }[]
    }
  | {
      type: "sorting"
      id: string
      title: string
      items: string[]
      correctOrder: string[]
    }
  | {
      type: "short_response"
      id: string
      prompt: string
      placeholder?: string
    }

export interface GuidedPromptItem {
  question: string
  answer: string
}

export interface LearningUnitData {
  id: string
  order_index: number
  title: string
  unit_type: string
  content_markdown: string
  real_world_examples: unknown[]
  ai_agent_connection: string
  key_takeaways: string[]
  content_blocks: ContentBlock[]
  interactive_config: {
    guided_prompts?: GuidedPromptItem[]
    activities?: InteractiveActivity[]
  }
}

export interface LearningPlayerPayload {
  course_title: string
  module: ModuleDetail
  has_content: boolean
  learning_units: LearningUnitData[]
}
