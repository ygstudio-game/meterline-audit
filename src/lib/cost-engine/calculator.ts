import {
  MODEL_CATALOG,
  getEligibleModels,
  getModelById,
} from "./models";
import { generateFixSnippet } from "./snippets";
import type {
  AuditResult,
  EfficiencyGrade,
  LineAuditResult,
  ModelAlternative,
  ModelSpec,
  WorkloadLine,
} from "./types";

const METERLINE_DISCOUNT = 0.2;
const CACHE_READS_PER_WRITE = 10;
const CONSERVATIVE_ROUTING_EASY_SHARE = 0.5;

function clamp01(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1, val));
}

function resolveEffectiveRates(
  model: ModelSpec,
  avgInputTokens: number,
): { inputPerM: number; outputPerM: number } {
  const isLongContext =
    model.longContextThresholdTokens !== undefined &&
    avgInputTokens > model.longContextThresholdTokens;

  return {
    inputPerM:
      model.inputPerM *
      (isLongContext ? (model.longContextInputMultiplier ?? 1) : 1),
    outputPerM:
      model.outputPerM *
      (isLongContext ? (model.longContextOutputMultiplier ?? 1) : 1),
  };
}

function uncachedMonthlyCost(
  model: ModelSpec,
  requestsPerMonth: number,
  avgInputTokens: number,
  avgOutputTokens: number,
): { inputUsd: number; outputUsd: number; totalUsd: number } {
  const { inputPerM, outputPerM } = resolveEffectiveRates(model, avgInputTokens);
  const inputUsd = (requestsPerMonth * avgInputTokens * inputPerM) / 1_000_000;
  const outputUsd =
    (requestsPerMonth * avgOutputTokens * outputPerM) / 1_000_000;
  return { inputUsd, outputUsd, totalUsd: inputUsd + outputUsd };
}

function computeLegCostWithCache(
  model: ModelSpec,
  requests: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  repeatedPrefixPct: number,
): { inputUsd: number; outputUsd: number; totalUsd: number; cacheSavedUsd: number } {
  const base = uncachedMonthlyCost(
    model,
    requests,
    avgInputTokens,
    avgOutputTokens,
  );
  const prefixShare = clamp01(repeatedPrefixPct);
  const prefixTokens = avgInputTokens * prefixShare;

  if (!model.supportsCaching || prefixTokens < model.minCacheTokens) {
    return { ...base, cacheSavedUsd: 0 };
  }

  const { inputPerM } = resolveEffectiveRates(model, avgInputTokens);
  const cachedEffectiveRate =
    (1 / CACHE_READS_PER_WRITE) * inputPerM * model.cacheWriteMultiplier +
    ((CACHE_READS_PER_WRITE - 1) / CACHE_READS_PER_WRITE) *
      inputPerM *
      model.cacheReadMultiplier;

  // Break-even guard
  if (cachedEffectiveRate >= inputPerM) {
    return { ...base, cacheSavedUsd: 0 };
  }

  const cachedTokensTotal = requests * prefixTokens;
  const uncachedTokensTotal = requests * (avgInputTokens - prefixTokens);
  const newInputUsd =
    (uncachedTokensTotal * inputPerM +
      cachedTokensTotal * cachedEffectiveRate) /
    1_000_000;

  return {
    inputUsd: newInputUsd,
    outputUsd: base.outputUsd,
    totalUsd: newInputUsd + base.outputUsd,
    cacheSavedUsd: Math.max(0, base.inputUsd - newInputUsd),
  };
}

function computeLegCostWithBatch(
  model: ModelSpec,
  requests: number,
  avgInputTokens: number,
  avgOutputTokens: number,
  repeatedPrefixPct: number,
  batchablePct: number,
): { finalLegUsd: number; batchSavedUsd: number } {
  const cachedLeg = computeLegCostWithCache(
    model,
    requests,
    avgInputTokens,
    avgOutputTokens,
    repeatedPrefixPct,
  );

  const batchShare = clamp01(batchablePct);
  if (!model.supportsBatch || batchShare <= 0) {
    return { finalLegUsd: cachedLeg.totalUsd, batchSavedUsd: 0 };
  }

  const syncFraction = 1 - batchShare;
  const syncCost = cachedLeg.totalUsd * syncFraction;

  if (model.stacksBatchCache) {
    const batchCost =
      cachedLeg.totalUsd * batchShare * (1 - model.batchDiscountFraction);
    const finalLegUsd = syncCost + batchCost;
    return {
      finalLegUsd,
      batchSavedUsd: Math.max(0, cachedLeg.totalUsd - finalLegUsd),
    };
  }

  // Non-stacking providers (Mistral, Groq): batch applies to uncached rates.
  // Pick min(batch-uncached, cached-non-batch) for the batchable slice.
  const uncachedLeg = uncachedMonthlyCost(
    model,
    requests,
    avgInputTokens,
    avgOutputTokens,
  );
  const batchSliceUncachedDiscounted =
    uncachedLeg.totalUsd * batchShare * (1 - model.batchDiscountFraction);
  const batchSliceCachedOnly = cachedLeg.totalUsd * batchShare;
  const bestBatchSlice = Math.min(
    batchSliceUncachedDiscounted,
    batchSliceCachedOnly,
  );

  const finalLegUsd = syncCost + bestBatchSlice;
  return {
    finalLegUsd,
    batchSavedUsd: Math.max(0, cachedLeg.totalUsd - finalLegUsd),
  };
}

function pickRoutedEasyModel(
  line: WorkloadLine,
  recommendedModel: ModelSpec,
): { easyModel: ModelSpec | null; easyShare: number } {
  if (
    line.taskType === "agentic_multi_step" ||
    line.qualityRequirement === "must_stay_frontier" ||
    recommendedModel.tier === "small"
  ) {
    return { easyModel: null, easyShare: 0 };
  }

  const smallCandidates = MODEL_CATALOG.filter(
    (m) => m.tier === "small" && line.avgInputTokens <= m.contextWindow,
  ).sort(
    (a, b) =>
      uncachedMonthlyCost(
        a,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens,
      ).totalUsd -
      uncachedMonthlyCost(
        b,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens,
      ).totalUsd,
  );

  const cheapestSmall = smallCandidates[0];
  if (!cheapestSmall || cheapestSmall.id === recommendedModel.id) {
    return { easyModel: null, easyShare: 0 };
  }

  return {
    easyModel: cheapestSmall,
    easyShare: CONSERVATIVE_ROUTING_EASY_SHARE,
  };
}

function buildReason(
  current: ModelSpec,
  recommended: ModelSpec,
  routedEasy: ModelSpec | null,
  line: WorkloadLine,
): string {
  if (current.id !== recommended.id) {
    return `Switching from ${current.name} to ${recommended.name} meets "${line.qualityRequirement.replaceAll("_", " ")}" for ${line.taskType.replaceAll("_", " ")} while cutting base token rates.`;
  }
  if (routedEasy) {
    return `Keep ${recommended.name} for complex queries and route 50% of simple requests to ${routedEasy.name} at session seams.`;
  }
  if (line.repeatedPrefixPct >= 0.3 && recommended.supportsCaching) {
    return `${recommended.name} already fits your tier; enable prompt caching on your ${Math.round(line.repeatedPrefixPct * 100)}% static prefix.`;
  }
  return `${recommended.name} is well-matched for this workload; Meterline committed capacity adds a flat 20% discount.`;
}

export function calculateLine(line: WorkloadLine): LineAuditResult {
  const currentModel = getModelById(line.modelId) ?? MODEL_CATALOG[0];
  const baseline = uncachedMonthlyCost(
    currentModel,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  );
  const baselineMonthlyUsd = baseline.totalUsd;

  // Stage 1a: Model Downgrade
  const eligible = getEligibleModels(
    line.taskType,
    line.qualityRequirement,
  ).filter((m) => line.avgInputTokens <= m.contextWindow);

  const sortedEligible = [...eligible].sort(
    (a, b) =>
      uncachedMonthlyCost(
        a,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens,
      ).totalUsd -
      uncachedMonthlyCost(
        b,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens,
      ).totalUsd,
  );

  const cheapestEligible = sortedEligible[0] ?? currentModel;
  const cheapestCost = uncachedMonthlyCost(
    cheapestEligible,
    line.requestsPerMonth,
    line.avgInputTokens,
    line.avgOutputTokens,
  ).totalUsd;

  const recommendedModel =
    cheapestCost < baselineMonthlyUsd ? cheapestEligible : currentModel;
  const postDowngradeMonthlyUsd =
    recommendedModel.id === currentModel.id ? baselineMonthlyUsd : cheapestCost;
  const downgradeUsd = Math.max(0, baselineMonthlyUsd - postDowngradeMonthlyUsd);

  // Stage 1b: Smart Routing (with agentic sticky-session guardrail)
  const { easyModel: routedEasyModel, easyShare: routingEasyShare } =
    pickRoutedEasyModel(line, recommendedModel);

  const hardReqs = line.requestsPerMonth * (1 - routingEasyShare);
  const easyReqs = line.requestsPerMonth * routingEasyShare;

  const postRoutingMonthlyUsd = routedEasyModel
    ? uncachedMonthlyCost(
        recommendedModel,
        hardReqs,
        line.avgInputTokens,
        line.avgOutputTokens,
      ).totalUsd +
      uncachedMonthlyCost(
        routedEasyModel,
        easyReqs,
        line.avgInputTokens,
        line.avgOutputTokens,
      ).totalUsd
    : postDowngradeMonthlyUsd;
  const routingUsd = Math.max(0, postDowngradeMonthlyUsd - postRoutingMonthlyUsd);

  // Stage 3: Prompt Caching (Input only, per leg with minCacheTokens & break-even guard)
  const hardCache = computeLegCostWithCache(
    recommendedModel,
    hardReqs,
    line.avgInputTokens,
    line.avgOutputTokens,
    line.repeatedPrefixPct,
  );
  const easyCache = routedEasyModel
    ? computeLegCostWithCache(
        routedEasyModel,
        easyReqs,
        line.avgInputTokens,
        line.avgOutputTokens,
        line.repeatedPrefixPct,
      )
    : { totalUsd: 0, cacheSavedUsd: 0 };

  const postCachingMonthlyUsd = hardCache.totalUsd + easyCache.totalUsd;
  const cachingUsd = Math.max(0, postRoutingMonthlyUsd - postCachingMonthlyUsd);

  // Stage 4: Batch / Off-Peak Pricing (respecting stackability matrix)
  const hardBatch = computeLegCostWithBatch(
    recommendedModel,
    hardReqs,
    line.avgInputTokens,
    line.avgOutputTokens,
    line.repeatedPrefixPct,
    line.batchablePct,
  );
  const easyBatch = routedEasyModel
    ? computeLegCostWithBatch(
        routedEasyModel,
        easyReqs,
        line.avgInputTokens,
        line.avgOutputTokens,
        line.repeatedPrefixPct,
        line.batchablePct,
      )
    : { finalLegUsd: 0, batchSavedUsd: 0 };

  const postBatchMonthlyUsd = hardBatch.finalLegUsd + easyBatch.finalLegUsd;
  const batchUsd = Math.max(0, postCachingMonthlyUsd - postBatchMonthlyUsd);

  // Stage 5: Meterline 20% Committed Capacity Discount (last)
  const meterlineUsd = postBatchMonthlyUsd * METERLINE_DISCOUNT;
  const finalMonthlyUsd = postBatchMonthlyUsd - meterlineUsd;

  // Top 3 eligible model options
  const topThreeModels: ModelAlternative[] = sortedEligible
    .slice(0, 3)
    .map((m) => {
      const est = uncachedMonthlyCost(
        m,
        line.requestsPerMonth,
        line.avgInputTokens,
        line.avgOutputTokens,
      ).totalUsd;
      return {
        model: m,
        estimatedMonthlyUsd: est,
        savingsVsBaselineUsd: baselineMonthlyUsd - est,
        tradeoff: m.tradeoffNote,
      };
    });

  return {
    line,
    currentModel,
    recommendedModel,
    routedEasyModel,
    routingEasyShare,
    baselineMonthlyUsd,
    postDowngradeMonthlyUsd,
    postRoutingMonthlyUsd,
    postCachingMonthlyUsd,
    postBatchMonthlyUsd,
    finalMonthlyUsd,
    totalSavingsMonthlyUsd: baselineMonthlyUsd - finalMonthlyUsd,
    levers: {
      downgradeUsd,
      routingUsd,
      cachingUsd,
      batchUsd,
      meterlineUsd,
    },
    reason: buildReason(currentModel, recommendedModel, routedEasyModel, line),
    topThreeModels,
  };
}

function computeEfficiencyGrade(savingsPct: number): EfficiencyGrade {
  if (savingsPct < 0.15) return "A";
  if (savingsPct < 0.35) return "B";
  if (savingsPct < 0.55) return "C";
  if (savingsPct < 0.75) return "D";
  return "F";
}

export function calculateAudit(lines: WorkloadLine[]): AuditResult {
  const lineResults = lines.map(calculateLine);

  const totalBaselineMonthlyUsd = lineResults.reduce(
    (acc, r) => acc + r.baselineMonthlyUsd,
    0,
  );
  const totalPreMeterlineMonthlyUsd = lineResults.reduce(
    (acc, r) => acc + r.postBatchMonthlyUsd,
    0,
  );
  const totalFinalMonthlyUsd = lineResults.reduce(
    (acc, r) => acc + r.finalMonthlyUsd,
    0,
  );
  const totalMonthlySavingsUsd = totalBaselineMonthlyUsd - totalFinalMonthlyUsd;
  const annualSavingsUsd = totalMonthlySavingsUsd * 12;
  const savingsPct =
    totalBaselineMonthlyUsd > 0
      ? totalMonthlySavingsUsd / totalBaselineMonthlyUsd
      : 0;

  const levers = lineResults.reduce(
    (acc, r) => ({
      downgradeUsd: acc.downgradeUsd + r.levers.downgradeUsd,
      routingUsd: acc.routingUsd + r.levers.routingUsd,
      cachingUsd: acc.cachingUsd + r.levers.cachingUsd,
      batchUsd: acc.batchUsd + r.levers.batchUsd,
      meterlineUsd: acc.meterlineUsd + r.levers.meterlineUsd,
    }),
    {
      downgradeUsd: 0,
      routingUsd: 0,
      cachingUsd: 0,
      batchUsd: 0,
      meterlineUsd: 0,
    },
  );

  return {
    lines: lineResults,
    totalBaselineMonthlyUsd,
    totalPreMeterlineMonthlyUsd,
    totalFinalMonthlyUsd,
    totalMonthlySavingsUsd,
    annualSavingsUsd,
    savingsPct,
    efficiencyGrade: computeEfficiencyGrade(savingsPct),
    levers,
    topFixSnippet: generateFixSnippet(lineResults),
  };
}
