import type { WorkloadLine } from "@/lib/cost-engine/types";

export interface WorkloadPreset {
  id: string;
  name: string;
  tagline: string;
  lines: WorkloadLine[];
}

export const WORKLOAD_PRESETS: WorkloadPreset[] = [
  {
    id: "support-bot",
    name: "Support Bot + Tagger",
    tagline: "40K customer chats + 200K nightly ticket tags",
    lines: [
      {
        id: "preset-chat",
        label: "Customer Support Bot",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 40_000,
        avgInputTokens: 3_500,
        avgOutputTokens: 450,
        taskType: "chat",
        qualityRequirement: "good_enough_is_fine",
        repeatedPrefixPct: 0.7,
        batchablePct: 0,
      },
      {
        id: "preset-tagger",
        label: "Nightly Ticket Tagger",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: 200_000,
        avgInputTokens: 1_200,
        avgOutputTokens: 120,
        taskType: "classification_extraction",
        qualityRequirement: "cheapest_that_works",
        repeatedPrefixPct: 0.4,
        batchablePct: 1.0,
      },
    ],
  },
  {
    id: "rag-copilot",
    name: "Enterprise RAG Copilot",
    tagline: "120K doc Q&A calls with 8K shared context",
    lines: [
      {
        id: "preset-rag",
        label: "Docs RAG Q&A",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 120_000,
        avgInputTokens: 8_000,
        avgOutputTokens: 600,
        taskType: "rag_qa",
        qualityRequirement: "good_enough_is_fine",
        repeatedPrefixPct: 0.75,
        batchablePct: 0.1,
      },
    ],
  },
  {
    id: "coding-agent",
    name: "Agentic Code Reviewer",
    tagline: "25K multi-step PR loops on frontier model",
    lines: [
      {
        id: "preset-agent",
        label: "PR Review Agent Loop",
        modelId: "claude-opus-5-5",
        requestsPerMonth: 25_000,
        avgInputTokens: 18_000,
        avgOutputTokens: 1_500,
        taskType: "agentic_multi_step",
        qualityRequirement: "must_stay_frontier",
        repeatedPrefixPct: 0.8,
        batchablePct: 0.2,
      },
    ],
  },
];
