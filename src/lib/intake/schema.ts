import { z } from "zod";
import { MODEL_CATALOG } from "@/lib/cost-engine/models";

const VALID_MODEL_IDS = new Set(MODEL_CATALOG.map((m) => m.id));

export const WorkloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().min(1).max(120),
  modelId: z
    .string()
    .refine((id) => VALID_MODEL_IDS.has(id), { message: "Unknown modelId" }),
  requestsPerMonth: z.number().finite().positive().max(1_000_000_000),
  avgInputTokens: z.number().finite().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().finite().int().min(1).max(500_000),
  taskType: z.enum([
    "chat",
    "classification_extraction",
    "summarisation",
    "code_generation",
    "rag_qa",
    "agentic_multi_step",
  ]),
  qualityRequirement: z.enum([
    "must_stay_frontier",
    "good_enough_is_fine",
    "cheapest_that_works",
  ]),
  repeatedPrefixPct: z.number().finite().min(0).max(1),
  batchablePct: z.number().finite().min(0).max(1),
});

export const WorkloadInputSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(20),
});

export const ParsedWorkloadResponseSchema = z.object({
  lines: z.array(WorkloadLineSchema).min(1).max(10),
  inferredFields: z.record(z.string(), z.array(z.string())).default({}),
});

export const PlainEnglishRequestSchema = z.object({
  text: z
    .string()
    .trim()
    .min(10, "Please describe your workload in at least 10 characters.")
    .max(1500, "Description must be 1,500 characters or fewer."),
});

export type ParsedWorkloadResponse = z.infer<
  typeof ParsedWorkloadResponseSchema
>;
