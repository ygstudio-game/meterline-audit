"use client";

import { Plus, Trash2 } from "lucide-react";
import { MODEL_CATALOG } from "@/lib/cost-engine/models";
import type {
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/cost-engine/types";
import { WORKLOAD_PRESETS } from "@/lib/intake/presets";

interface WorkloadFormProps {
  lines: WorkloadLine[];
  inferredFields: Record<string, string[]>;
  onChange: (
    lines: WorkloadLine[],
    inferredFields: Record<string, string[]>,
  ) => void;
  onCalculate: () => void;
  calculating: boolean;
}

const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat / Assistant",
  classification_extraction: "Classification / Extraction",
  summarisation: "Summarisation",
  code_generation: "Code Generation",
  rag_qa: "RAG / Q&A",
  agentic_multi_step: "Agentic / Multi-step",
};

const QUALITY_LABELS: Record<QualityRequirement, string> = {
  must_stay_frontier: "Must stay frontier",
  good_enough_is_fine: "Good enough is fine",
  cheapest_that_works: "Cheapest that works",
};

function InferredBadge({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800">
      Inferred
    </span>
  );
}

export function WorkloadForm({
  lines,
  inferredFields,
  onChange,
  onCalculate,
  calculating,
}: WorkloadFormProps) {
  function updateLine<K extends keyof WorkloadLine>(
    idx: number,
    field: K,
    value: WorkloadLine[K],
  ) {
    const target = lines[idx];
    const nextLines = lines.map((l, i) =>
      i === idx ? { ...l, [field]: value } : l,
    );
    const currentInferred = inferredFields[target.id] ?? [];
    const nextInferred = {
      ...inferredFields,
      [target.id]: currentInferred.filter((f) => f !== field),
    };
    onChange(nextLines, nextInferred);
  }

  function addLine() {
    const id = `line-${Date.now().toString(36)}`;
    const next: WorkloadLine = {
      id,
      label: `Workload #${lines.length + 1}`,
      modelId: "gpt-6.2-sol",
      requestsPerMonth: 50_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 300,
      taskType: "chat",
      qualityRequirement: "good_enough_is_fine",
      repeatedPrefixPct: 0.4,
      batchablePct: 0.2,
    };
    onChange([...lines, next], inferredFields);
  }

  function removeLine(idx: number) {
    if (lines.length <= 1) return;
    onChange(
      lines.filter((_, i) => i !== idx),
      inferredFields,
    );
  }

  function applyPreset(presetId: string) {
    const preset = WORKLOAD_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    onChange(
      preset.lines.map((l) => ({ ...l })),
      {},
    );
  }

  return (
    <section
      aria-labelledby="workload-form-heading"
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <h2
            id="workload-form-heading"
            className="text-base font-semibold text-slate-900"
          >
            Workload Lines
          </h2>
          <p className="text-xs text-slate-500">
            Load a 1-click preset or customize your production traffic below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {WORKLOAD_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              title={preset.tagline}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-teal-700 hover:bg-teal-50 hover:text-teal-900"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-5">
        {lines.map((line, idx) => {
          const inferred = new Set(inferredFields[line.id] ?? []);
          return (
            <div
              key={line.id}
              className="rounded-lg border border-slate-200 bg-slate-50/60 p-4"
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex-1">
                  <label
                    htmlFor={`label-${line.id}`}
                    className="sr-only"
                  >
                    Workload name
                  </label>
                  <input
                    id={`label-${line.id}`}
                    type="text"
                    value={line.label}
                    onChange={(e) => updateLine(idx, "label", e.target.value)}
                    className="w-full max-w-xs rounded border border-transparent bg-transparent px-1.5 py-0.5 text-sm font-semibold text-slate-900 focus:border-slate-300 focus:bg-white focus:outline-none"
                  />
                </div>
                {lines.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeLine(idx)}
                    aria-label={`Remove ${line.label}`}
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label
                    htmlFor={`model-${line.id}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    Current Model
                    <InferredBadge show={inferred.has("modelId")} />
                  </label>
                  <select
                    id={`model-${line.id}`}
                    value={line.modelId}
                    onChange={(e) => updateLine(idx, "modelId", e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
                  >
                    {MODEL_CATALOG.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.providerLabel} — {m.name} (${m.inputPerM}/${m.outputPerM})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`task-${line.id}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    Task Type
                    <InferredBadge show={inferred.has("taskType")} />
                  </label>
                  <select
                    id={`task-${line.id}`}
                    value={line.taskType}
                    onChange={(e) =>
                      updateLine(idx, "taskType", e.target.value as TaskType)
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
                  >
                    {Object.entries(TASK_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`quality-${line.id}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    Quality Requirement
                    <InferredBadge show={inferred.has("qualityRequirement")} />
                  </label>
                  <select
                    id={`quality-${line.id}`}
                    value={line.qualityRequirement}
                    onChange={(e) =>
                      updateLine(
                        idx,
                        "qualityRequirement",
                        e.target.value as QualityRequirement,
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
                  >
                    {Object.entries(QUALITY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`reqs-${line.id}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    Requests / Month
                    <InferredBadge show={inferred.has("requestsPerMonth")} />
                  </label>
                  <input
                    id={`reqs-${line.id}`}
                    type="number"
                    min={1}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      updateLine(
                        idx,
                        "requestsPerMonth",
                        Math.max(1, Number(e.target.value) || 1),
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`in-tok-${line.id}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    Avg Input Tokens / Req
                    <InferredBadge show={inferred.has("avgInputTokens")} />
                  </label>
                  <input
                    id={`in-tok-${line.id}`}
                    type="number"
                    min={1}
                    value={line.avgInputTokens}
                    onChange={(e) =>
                      updateLine(
                        idx,
                        "avgInputTokens",
                        Math.max(1, Number(e.target.value) || 1),
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`out-tok-${line.id}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    Avg Output Tokens / Req
                    <InferredBadge show={inferred.has("avgOutputTokens")} />
                  </label>
                  <input
                    id={`out-tok-${line.id}`}
                    type="number"
                    min={1}
                    value={line.avgOutputTokens}
                    onChange={(e) =>
                      updateLine(
                        idx,
                        "avgOutputTokens",
                        Math.max(1, Number(e.target.value) || 1),
                      )
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`prefix-${line.id}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    Repeated Prefix ({Math.round(line.repeatedPrefixPct * 100)}%)
                    <InferredBadge show={inferred.has("repeatedPrefixPct")} />
                  </label>
                  <input
                    id={`prefix-${line.id}`}
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(line.repeatedPrefixPct * 100)}
                    onChange={(e) =>
                      updateLine(
                        idx,
                        "repeatedPrefixPct",
                        Number(e.target.value) / 100,
                      )
                    }
                    className="mt-2 w-full accent-teal-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor={`batch-${line.id}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    Can Wait ≤24h ({Math.round(line.batchablePct * 100)}%)
                    <InferredBadge show={inferred.has("batchablePct")} />
                  </label>
                  <input
                    id={`batch-${line.id}`}
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(line.batchablePct * 100)}
                    onChange={(e) =>
                      updateLine(
                        idx,
                        "batchablePct",
                        Number(e.target.value) / 100,
                      )
                    }
                    className="mt-2 w-full accent-teal-700"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={addLine}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Workload Line
        </button>

        <button
          type="button"
          onClick={onCalculate}
          disabled={calculating}
          className="inline-flex items-center justify-center rounded-lg bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2 disabled:opacity-60"
        >
          {calculating ? "Auditing..." : "Run Cost Audit →"}
        </button>
      </div>
    </section>
  );
}
