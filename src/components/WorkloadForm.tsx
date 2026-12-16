"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Plus, Trash2 } from "lucide-react";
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
  slug: string | null;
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
    <span className="ml-1.5 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-900">
      Inferred
    </span>
  );
}

export function WorkloadForm({
  lines,
  inferredFields,
  slug,
  onChange,
  onCalculate,
  calculating,
}: WorkloadFormProps) {
  const [copiedSlug, setCopiedSlug] = useState(false);

  async function copyShareLink() {
    if (!slug) return;
    const url = `${window.location.origin}/r/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(true);
      setTimeout(() => setCopiedSlug(false), 2000);
    } catch {
      // ignore
    }
  }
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
      className="rounded-lg border border-slate-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h2
            id="workload-form-heading"
            className="text-base font-semibold text-slate-900"
          >
            Workload Configuration
          </h2>
          <p className="text-xs text-slate-600">
            Load a realistic preset or edit your production traffic below.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {WORKLOAD_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              title={preset.tagline}
              className="btn-press min-h-[36px] rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-teal-950 hover:border-teal-700 hover:bg-teal-50 focus:outline-none focus:ring-2 focus:ring-teal-700/30"
            >
              {preset.name}
            </button>
          ))}
        </div>
      </div>

      {/* Flat hairline-divided rows (no nested cards) */}
      <div className="divide-y divide-slate-200">
        {lines.map((line, idx) => {
          const inferred = new Set(inferredFields[line.id] ?? []);
          return (
            <div key={line.id} className="py-5 first:pt-4 last:pb-2">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex-1">
                  <label htmlFor={`label-${line.id}`} className="sr-only">
                    Workload name
                  </label>
                  <input
                    id={`label-${line.id}`}
                    type="text"
                    value={line.label}
                    onChange={(e) => updateLine(idx, "label", e.target.value)}
                    className="w-full max-w-xs rounded border border-transparent bg-transparent px-1.5 py-1 text-sm font-semibold text-slate-900 hover:border-slate-200 focus:border-teal-700 focus:bg-white focus:outline-none"
                  />
                </div>
                {lines.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => removeLine(idx)}
                    aria-label={`Remove ${line.label}`}
                    className="btn-press inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md text-rose-700 hover:bg-rose-50 hover:text-rose-900 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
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
                    className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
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
                    className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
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
                    className="mt-1 min-h-[40px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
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
                    className="tabular-nums mt-1 min-h-[40px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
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
                    className="tabular-nums mt-1 min-h-[40px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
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
                    className="tabular-nums mt-1 min-h-[40px] w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 font-mono text-xs text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/20"
                  />
                </div>

                <div className="py-1">
                  <label
                    htmlFor={`prefix-${line.id}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    Repeated Prefix (
                    <span className="tabular-nums font-mono">
                      {Math.round(line.repeatedPrefixPct * 100)}%
                    </span>
                    )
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
                    className="mt-2.5 h-2 w-full cursor-pointer accent-teal-700"
                  />
                </div>

                <div className="py-1">
                  <label
                    htmlFor={`batch-${line.id}`}
                    className="block text-xs font-medium text-slate-700"
                  >
                    Can Wait ≤24h (
                    <span className="tabular-nums font-mono">
                      {Math.round(line.batchablePct * 100)}%
                    </span>
                    )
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
                    className="mt-2.5 h-2 w-full cursor-pointer accent-teal-700"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <button
          type="button"
          onClick={addLine}
          className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-slate-400"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Workload Line
        </button>

        <button
          type="button"
          onClick={onCalculate}
          disabled={calculating}
          className="btn-press inline-flex min-h-[44px] items-center justify-center rounded-md bg-teal-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2 disabled:opacity-60"
        >
          {calculating ? "Saving Share Link..." : "Save & Share Audit Link →"}
        </button>
      </div>

      {slug ? (
        <div
          role="status"
          aria-live="polite"
          className="animate-enter mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-teal-300 bg-teal-50 px-4 py-3 text-xs text-teal-950"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">Shareable report ready:</span>
            <Link
              href={`/r/${slug}`}
              className="font-mono font-semibold text-teal-900 underline"
            >
              /r/{slug}
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyShareLink}
              className="btn-press inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-teal-700 bg-white px-3 py-1 font-semibold text-teal-950 hover:bg-teal-100"
            >
              {copiedSlug ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Link
                </>
              )}
            </button>
            <Link
              href={`/r/${slug}`}
              className="btn-press inline-flex min-h-[34px] items-center gap-1 rounded-md bg-teal-800 px-3 py-1 font-semibold text-white hover:bg-teal-900"
            >
              Open
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : null}
    </section>
  );
}
