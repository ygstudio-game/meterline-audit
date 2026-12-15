export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

export type ModelTier = "flagship" | "mid" | "small";

export type TaskType =
  | "chat"
  | "classification_extraction"
  | "summarisation"
  | "code_generation"
  | "rag_qa"
  | "agentic_multi_step";

export type QualityRequirement =
  | "must_stay_frontier"
  | "good_enough_is_fine"
  | "cheapest_that_works";

export interface ModelSpec {
  id: string;
  name: string;
  provider: ProviderId;
  providerLabel: string;
  tier: ModelTier;
  /** Standard USD per 1M input tokens */
  inputPerM: number;
  /** Standard USD per 1M output tokens */
  outputPerM: number;
  /** Whether prompt caching is supported on this model */
  supportsCaching: boolean;
  /** Cache read price multiplier relative to inputPerM (e.g. 0.05 = 95% off) */
  cacheReadMultiplier: number;
  /** Cache write price multiplier relative to inputPerM (1.0 = no write surcharge, 1.25 = +25%) */
  cacheWriteMultiplier: number;
  /** Minimum prefix tokens required for prompt caching to activate */
  minCacheTokens: number;
  /** Whether 24h async Batch API (or Off-Peak discount) is supported */
  supportsBatch: boolean;
  /** Discount fraction on batch/off-peak (e.g. 0.50 = 50% off) */
  batchDiscountFraction: number;
  /** Whether batch discount stacks on top of cached input prices */
  stacksBatchCache: boolean;
  /** Whether this model uses DeepSeek's Off-Peak window instead of a 24h Batch queue */
  usesOffPeakInsteadOfBatch?: boolean;
  /** Input token threshold above which long-context pricing applies */
  longContextThresholdTokens?: number;
  longContextInputMultiplier?: number;
  longContextOutputMultiplier?: number;
  contextWindow: number;
  /** Short tradeoff description for Top-3 model comparisons */
  tradeoffNote: string;
}

export interface WorkloadLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  qualityRequirement: QualityRequirement;
  /** Share of input tokens that form a static repeated prefix (0..1) */
  repeatedPrefixPct: number;
  /** Share of requests that can wait up to 24h (0..1) */
  batchablePct: number;
}

export interface LeverBreakdown {
  downgradeUsd: number;
  routingUsd: number;
  cachingUsd: number;
  batchUsd: number;
  meterlineUsd: number;
}

export interface ModelAlternative {
  model: ModelSpec;
  estimatedMonthlyUsd: number;
  savingsVsBaselineUsd: number;
  tradeoff: string;
}

export interface LineAuditResult {
  line: WorkloadLine;
  currentModel: ModelSpec;
  recommendedModel: ModelSpec;
  routedEasyModel: ModelSpec | null;
  routingEasyShare: number;
  baselineMonthlyUsd: number;
  postDowngradeMonthlyUsd: number;
  postRoutingMonthlyUsd: number;
  postCachingMonthlyUsd: number;
  postBatchMonthlyUsd: number;
  finalMonthlyUsd: number;
  totalSavingsMonthlyUsd: number;
  levers: LeverBreakdown;
  reason: string;
  topThreeModels: ModelAlternative[];
}

export type EfficiencyGrade = "A" | "B" | "C" | "D" | "F";

export interface FixSnippet {
  title: string;
  lever: string;
  language: string;
  code: string;
}

export interface AuditResult {
  lines: LineAuditResult[];
  totalBaselineMonthlyUsd: number;
  totalPreMeterlineMonthlyUsd: number;
  totalFinalMonthlyUsd: number;
  totalMonthlySavingsUsd: number;
  annualSavingsUsd: number;
  savingsPct: number;
  efficiencyGrade: EfficiencyGrade;
  levers: LeverBreakdown;
  topFixSnippet: FixSnippet;
}
