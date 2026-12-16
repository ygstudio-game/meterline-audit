import { getModelById } from "@/lib/cost-engine/models";
import type { WorkloadLine } from "@/lib/cost-engine/types";

export interface CsvImportResult {
  lines: WorkloadLine[];
  inferredFields: Record<string, string[]>;
  providerDetected: "openai" | "anthropic" | "generic";
  rowCount: number;
}

export const SAMPLE_USAGE_CSV = `usage_date_utc,model,num_model_requests,input_tokens,input_cached_tokens,output_tokens
2026-12-01,gpt-6.3-astra,42000,126000000,88200000,16800000
2026-12-02,claude-sonnet-5-5,18000,72000000,14400000,9000000
2026-12-03,claude-haiku-5-5,150000,120000000,0,18000000`;

function splitCsvRow(line: string): string[] {
  const cols: string[] = [];
  let cur = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      cols.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  cols.push(cur.trim());
  return cols;
}

export function mapCsvModelToCatalogId(rawModel: string): string {
  const cleaned = rawModel.trim().toLowerCase();
  if (getModelById(cleaned)) return cleaned;

  if (cleaned.includes("opus") || cleaned.includes("claude-3-opus")) {
    return "claude-opus-5-5";
  }
  if (cleaned.includes("sonnet")) return "claude-sonnet-5-5";
  if (cleaned.includes("haiku")) return "claude-haiku-5-5";
  if (cleaned.includes("o1") || cleaned.includes("o3") || cleaned.includes("gpt-4") || cleaned.includes("astra")) {
    return "gpt-6.3-astra";
  }
  if (cleaned.includes("gpt-5") || cleaned.includes("sol")) return "gpt-6.2-sol";
  if (cleaned.includes("mini") || cleaned.includes("nano") || cleaned.includes("luna")) {
    return "gpt-6-luna";
  }
  if (cleaned.includes("gemini") && cleaned.includes("pro")) return "gemini-4-carbon";
  if (cleaned.includes("gemini") && cleaned.includes("lite")) return "gemini-3.1-flash-lite";
  if (cleaned.includes("gemini")) return "gemini-4-hydrogen";
  if (cleaned.includes("deepseek") && cleaned.includes("pro")) return "deepseek-v4-pro";
  if (cleaned.includes("deepseek")) return "deepseek-flash";
  if (cleaned.includes("mistral") && cleaned.includes("large")) return "mistral-large-4";
  if (cleaned.includes("mistral")) return "mistral-small-4";
  if (cleaned.includes("llama-3.1-8b")) return "llama-3.1-8b-instant";
  if (cleaned.includes("llama")) return "llama-3.3-70b-versatile";

  return "gpt-6.2-sol";
}

function numVal(val: string | undefined): number {
  if (!val) return 0;
  const n = Number(val.replace(/,/g, ""));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

export function parseUsageCsv(csvText: string): CsvImportResult {
  const rawLines = csvText
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (rawLines.length < 2) {
    throw new Error("CSV must include a header row and at least one usage row.");
  }

  const headers = splitCsvRow(rawLines[0]).map((h) => h.toLowerCase());
  const idx = (names: string[]) =>
    headers.findIndex((h) => names.includes(h));

  const modelIdx = idx(["model", "model_version", "snapshot_id"]);
  if (modelIdx === -1) {
    throw new Error(
      "Missing model column (expected 'model', 'model_version', or 'snapshot_id').",
    );
  }

  const reqIdx = idx(["num_model_requests", "n_requests", "requests"]);
  const inIdx = idx([
    "input_tokens",
    "n_context_tokens_total",
    "prompt_tokens",
    "input_uncached_tokens",
  ]);
  const cachedIdx = idx([
    "input_cached_tokens",
    "usage_input_tokens_cache_read",
    "cache_read",
    "cached_tokens",
  ]);
  const anthropicNoCacheIdx = idx(["usage_input_tokens_no_cache"]);
  const anthropicWrite5mIdx = idx(["usage_input_tokens_cache_write_5m"]);
  const anthropicWrite1hIdx = idx(["usage_input_tokens_cache_write_1h"]);
  const outIdx = idx([
    "output_tokens",
    "usage_output_tokens",
    "n_generated_tokens_total",
    "completion_tokens",
  ]);
  const batchIdx = idx(["batch", "is_batch"]);

  const providerDetected: CsvImportResult["providerDetected"] =
    anthropicNoCacheIdx !== -1 || headers.includes("model_version")
      ? "anthropic"
      : reqIdx !== -1 || cachedIdx !== -1 || inIdx !== -1
        ? "openai"
        : "generic";

  const buckets = new Map<
    string,
    {
      requests: number;
      hasRequestsCol: boolean;
      totalInput: number;
      cachedInput: number;
      hasCacheCol: boolean;
      totalOutput: number;
      batchRequests: number;
    }
  >();

  let parsedRows = 0;

  for (let r = 1; r < rawLines.length; r++) {
    const cols = splitCsvRow(rawLines[r]);
    const rawModel = cols[modelIdx] ?? "";
    if (!rawModel) continue;

    const modelId = mapCsvModelToCatalogId(rawModel);
    const reqs = reqIdx !== -1 ? numVal(cols[reqIdx]) : 0;

    const cached = cachedIdx !== -1 ? numVal(cols[cachedIdx]) : 0;
    const uncached =
      anthropicNoCacheIdx !== -1
        ? numVal(cols[anthropicNoCacheIdx]) +
          numVal(cols[anthropicWrite5mIdx]) +
          numVal(cols[anthropicWrite1hIdx])
        : inIdx !== -1
          ? numVal(cols[inIdx])
          : 0;

    // OpenAI input_tokens often includes cached tokens; Anthropic no_cache excludes cache_read
    const rowInput =
      anthropicNoCacheIdx !== -1 ? uncached + cached : Math.max(uncached, cached);
    const rowOutput = outIdx !== -1 ? numVal(cols[outIdx]) : 0;
    if (rowInput === 0 && rowOutput === 0 && reqs === 0) continue;

    parsedRows++;
    const isBatch =
      batchIdx !== -1 &&
      ["true", "1", "yes", "batch"].includes((cols[batchIdx] ?? "").toLowerCase());

    const prev = buckets.get(modelId) ?? {
      requests: 0,
      hasRequestsCol: reqIdx !== -1,
      totalInput: 0,
      cachedInput: 0,
      hasCacheCol: cachedIdx !== -1,
      totalOutput: 0,
      batchRequests: 0,
    };

    const rowReqs = reqs > 0 ? reqs : Math.max(1, Math.round((rowInput || 2000) / 2000));
    prev.requests += rowReqs;
    prev.totalInput += rowInput;
    prev.cachedInput += cached;
    if (isBatch) prev.batchRequests += rowReqs;
    prev.totalOutput += rowOutput;

    buckets.set(modelId, prev);
  }

  if (buckets.size === 0) {
    throw new Error("No valid token or request rows found in CSV.");
  }

  const lines: WorkloadLine[] = [];
  const inferredFields: Record<string, string[]> = {};
  let idxNum = 1;

  for (const [modelId, agg] of buckets.entries()) {
    const id = `csv-${idxNum++}`;
    const catalog = getModelById(modelId);
    const requestsPerMonth = Math.max(1, Math.round(agg.requests));
    const avgInputTokens = Math.max(
      1,
      Math.round(agg.totalInput / requestsPerMonth),
    );
    const avgOutputTokens = Math.max(
      1,
      Math.round(agg.totalOutput / requestsPerMonth),
    );
    const repeatedPrefixPct =
      agg.hasCacheCol && agg.totalInput > 0
        ? Math.min(1, Math.max(0, Number((agg.cachedInput / agg.totalInput).toFixed(2))))
        : 0.25;
    const batchablePct =
      batchIdx !== -1 && agg.requests > 0
        ? Math.min(1, Math.max(0, Number((agg.batchRequests / agg.requests).toFixed(2))))
        : 0.15;

    lines.push({
      id,
      label: catalog ? `${catalog.name} (CSV)` : `${modelId} (CSV)`,
      modelId,
      requestsPerMonth,
      avgInputTokens,
      avgOutputTokens,
      taskType: "chat",
      qualityRequirement: "good_enough_is_fine",
      repeatedPrefixPct,
      batchablePct,
    });

    const inferred: string[] = ["taskType", "qualityRequirement"];
    if (!agg.hasRequestsCol) inferred.push("requestsPerMonth");
    if (!agg.hasCacheCol) inferred.push("repeatedPrefixPct");
    if (batchIdx === -1) inferred.push("batchablePct");
    inferredFields[id] = inferred;
  }

  return {
    lines,
    inferredFields,
    providerDetected,
    rowCount: parsedRows,
  };
}

