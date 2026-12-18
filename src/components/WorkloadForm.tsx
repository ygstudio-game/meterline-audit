"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  HelpCircle,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { getModelById, MODEL_CATALOG } from "@/lib/cost-engine/models";
import type {
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/cost-engine/types";
import { parseUsageCsv, SAMPLE_USAGE_CSV } from "@/lib/intake/csv-import";
import { WORKLOAD_PRESETS } from "@/lib/intake/presets";
import { NumericField } from "./NumericField";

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
    <span className="ml-1.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-amber-900">
      Inferred
    </span>
  );
}

function FieldTooltip({ label, text }: { label: string; text: string }) {
  const [hoverOpen, setHoverOpen] = useState(false);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const open = hoverOpen || pinnedOpen;

  return (
    <span
      className="relative ml-1 inline-flex items-center align-middle"
      onMouseEnter={() => setHoverOpen(true)}
      onMouseLeave={() => setHoverOpen(false)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setHoverOpen(false);
          setPinnedOpen(false);
        }
      }}
    >
      <button
        type="button"
        aria-label={`Explain ${label}`}
        aria-expanded={open}
        onClick={() => setPinnedOpen((prev) => !prev)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setHoverOpen(false);
            setPinnedOpen(false);
          }
        }}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-700/40"
      >
        <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      {open ? (
        <span
          role="tooltip"
          className="animate-popover absolute bottom-full left-0 z-30 mb-1.5 w-56 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-normal leading-relaxed text-white sm:left-1/2 sm:w-60 sm:-translate-x-1/2"
        >
          {text}
        </span>
      ) : null}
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
  const [csvStatus, setCsvStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);
  const [newlyAddedId, setNewlyAddedId] = useState<string | null>(null);
  const [exitingIds, setExitingIds] = useState<Record<string, boolean>>({});
  const addTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestLinesRef = useRef(lines);
  latestLinesRef.current = lines;
  const latestInferredRef = useRef(inferredFields);
  latestInferredRef.current = inferredFields;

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
    if (addTimerRef.current) clearTimeout(addTimerRef.current);
    setNewlyAddedId(id);
    addTimerRef.current = setTimeout(() => {
      setNewlyAddedId((prev) => (prev === id ? null : prev));
    }, 180);
    onChange([...lines, next], inferredFields);
  }

  function duplicateLine(idx: number) {
    const source = lines[idx];
    if (!source) return;
    const id = `line-${Date.now().toString(36)}`;
    const copy: WorkloadLine = {
      ...source,
      id,
      label: `${source.label} (Copy)`,
    };
    if (addTimerRef.current) clearTimeout(addTimerRef.current);
    setNewlyAddedId(id);
    addTimerRef.current = setTimeout(() => {
      setNewlyAddedId((prev) => (prev === id ? null : prev));
    }, 180);
    const nextLines = [...lines];
    nextLines.splice(idx + 1, 0, copy);
    onChange(nextLines, inferredFields);
  }

  function removeLine(idx: number) {
    if (lines.length <= 1) return;
    const target = lines[idx];
    if (!target || exitingIds[target.id]) return;
    const targetId = target.id;
    setExitingIds((prev) => ({ ...prev, [targetId]: true }));
    setTimeout(() => {
      setExitingIds((prev) => {
        const next = { ...prev };
        delete next[targetId];
        return next;
      });
      onChange(
        latestLinesRef.current.filter((l) => l.id !== targetId),
        latestInferredRef.current,
      );
    }, 150);
  }

  function applyPreset(presetId: string) {
    const preset = WORKLOAD_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setCsvStatus(null);
    onChange(
      preset.lines.map((l) => ({ ...l })),
      {},
    );
  }

  async function handleCsvFileChange(
    e: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setCsvStatus({
        ok: false,
        message: "CSV file exceeds 2 MB limit.",
      });
      return;
    }

    try {
      const text = await file.text();
      const parsed = parseUsageCsv(text);
      onChange(parsed.lines, parsed.inferredFields);
      setCsvStatus({
        ok: true,
        message: `Imported ${parsed.lines.length} model line(s) from ${parsed.rowCount} ${parsed.providerDetected.toUpperCase()} CSV row(s). Review 'Inferred' badges before saving.`,
      });
    } catch (err) {
      setCsvStatus({
        ok: false,
        message:
          err instanceof Error ? err.message : "Could not parse usage CSV.",
      });
    }
  }

  function downloadSampleCsv() {
    const blob = new Blob([SAMPLE_USAGE_CSV], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "meterline-sample-usage.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section
      aria-labelledby="workload-form-heading"
      className="rounded-lg border border-zinc-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-200 pb-4">
        <div>
          <h2
            id="workload-form-heading"
            className="text-base font-semibold text-zinc-900"
          >
            Workload Configuration
          </h2>
          <p className="text-xs text-zinc-600">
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
              className="btn-press min-h-[36px] rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-emerald-950 hover:border-emerald-700 hover:bg-emerald-50 focus:outline-none focus:ring-2 focus:ring-emerald-700/30"
            >
              {preset.name}
            </button>
          ))}
          <input
            ref={csvInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvFileChange}
            className="sr-only"
            aria-label="Upload OpenAI or Anthropic usage CSV"
          />
          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-zinc-300 bg-zinc-50 px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-700/30"
          >
            <Upload className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            Import Usage CSV
          </button>
          <button
            type="button"
            onClick={downloadSampleCsv}
            title="Download sample OpenAI/Anthropic CSV"
            className="btn-press inline-flex min-h-[36px] items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Sample CSV
          </button>
        </div>
      </div>

      <p className="mt-2 text-xs text-zinc-600">
        Required fields are marked inline. CSV import accepts OpenAI (
        <code className="font-mono text-zinc-800">num_model_requests</code>,{" "}
        <code className="font-mono text-zinc-800">input_tokens</code>) and Anthropic (
        <code className="font-mono text-zinc-800">usage_input_tokens_no_cache</code>)
        exports.
      </p>

      {csvStatus ? (
        <div
          role="status"
          aria-live="polite"
          className={`animate-enter mt-3 rounded-md border px-3 py-2 text-xs ${
            csvStatus.ok
              ? "border-emerald-300 bg-emerald-50 text-emerald-950"
              : "border-amber-300 bg-amber-50 text-amber-950"
          }`}
        >
          {csvStatus.message}
        </div>
      ) : null}

      {/* Flat hairline-divided rows (no nested cards) */}
      <div className="divide-y divide-zinc-200">
        {lines.map((line, idx) => {
          const inferred = new Set(inferredFields[line.id] ?? []);
          const modelSpec = getModelById(line.modelId);
          const lineMonthlyUsd = modelSpec
            ? ((line.requestsPerMonth *
                (line.avgInputTokens * modelSpec.inputPerM +
                  line.avgOutputTokens * modelSpec.outputPerM)) /
                1_000_000)
            : 0;
          const rowAnimClass =
            exitingIds[line.id]
              ? "row-exit"
              : newlyAddedId === line.id
                ? "animate-row-enter"
                : "";
          return (
            <div
              key={line.id}
              className={`row-hover py-5 first:pt-4 last:pb-2 ${rowAnimClass}`}
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-1 items-center gap-2 min-w-0">
                  <label htmlFor={`label-${line.id}`} className="sr-only">
                    Workload name
                  </label>
                  <input
                    id={`label-${line.id}`}
                    type="text"
                    value={line.label}
                    onChange={(e) => updateLine(idx, "label", e.target.value)}
                    className="min-h-[36px] w-full max-w-xs rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm font-semibold text-zinc-900 hover:border-zinc-200 focus:border-emerald-700 focus:bg-white focus:outline-none"
                  />
                  <span className="tabular-nums shrink-0 rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-xs font-medium text-zinc-700">
                    ${lineMonthlyUsd >= 100 ? Math.round(lineMonthlyUsd).toLocaleString("en-US") : lineMonthlyUsd.toFixed(2)}/mo
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => duplicateLine(idx)}
                    aria-label={`Duplicate ${line.label}`}
                    title="Duplicate workload line"
                    className="btn-press inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 focus:outline-none focus:ring-2 focus:ring-zinc-400"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {lines.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => removeLine(idx)}
                      aria-label={`Remove ${line.label}`}
                      title="Remove workload line"
                      className="btn-press inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-md text-rose-700 hover:bg-rose-50 hover:text-rose-900 focus:outline-none focus:ring-2 focus:ring-rose-500/30"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3.5 bg-zinc-50 p-3.5 sm:grid-cols-2">
                <div>
                  <div className="flex items-center">
                    <label
                      htmlFor={`model-${line.id}`}
                      className="text-xs font-medium text-zinc-800"
                    >
                      Model
                    </label>
                    <FieldTooltip
                      label="Model"
                      text="The LLM currently handling this job."
                    />
                    <InferredBadge show={inferred.has("modelId")} />
                  </div>
                  <select
                    id={`model-${line.id}`}
                    value={line.modelId}
                    onChange={(e) => updateLine(idx, "modelId", e.target.value)}
                    className="mt-1 min-h-[40px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                  >
                    {MODEL_CATALOG.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.providerLabel}: {m.name} (${m.inputPerM}/${m.outputPerM})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center">
                    <label
                      htmlFor={`task-${line.id}`}
                      className="text-xs font-medium text-zinc-800"
                    >
                      Workload Type
                    </label>
                    <FieldTooltip
                      label="Workload Type"
                      text="Determines which smaller models can match frontier quality for your use case."
                    />
                    <InferredBadge show={inferred.has("taskType")} />
                  </div>
                  <select
                    id={`task-${line.id}`}
                    value={line.taskType}
                    onChange={(e) =>
                      updateLine(idx, "taskType", e.target.value as TaskType)
                    }
                    className="mt-1 min-h-[40px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                  >
                    {Object.entries(TASK_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center">
                    <label
                      htmlFor={`quality-${line.id}`}
                      className="text-xs font-medium text-zinc-800"
                    >
                      Quality Bar
                    </label>
                    <FieldTooltip
                      label="Quality Bar"
                      text="Controls how aggressively we recommend cheaper or smaller models."
                    />
                    <InferredBadge show={inferred.has("qualityRequirement")} />
                  </div>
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
                    className="mt-1 min-h-[40px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-2 text-xs text-zinc-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                  >
                    {Object.entries(QUALITY_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center">
                    <label
                      htmlFor={`reqs-${line.id}`}
                      className="text-xs font-medium text-zinc-800"
                    >
                      Monthly Requests
                    </label>
                    <FieldTooltip
                      label="Monthly Requests"
                      text="Total API calls per month for this job."
                    />
                    <InferredBadge show={inferred.has("requestsPerMonth")} />
                  </div>
                  <NumericField
                    id={`reqs-${line.id}`}
                    min={1}
                    value={line.requestsPerMonth}
                    onCommit={(val) => updateLine(idx, "requestsPerMonth", val)}
                    className="tabular-nums mt-1 min-h-[40px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-2 font-mono text-xs text-zinc-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                  />
                </div>

                <div>
                  <div className="flex items-center">
                    <label
                      htmlFor={`in-tok-${line.id}`}
                      className="text-xs font-medium text-zinc-800"
                    >
                      Input Tokens / Call
                    </label>
                    <FieldTooltip
                      label="Input Tokens per Call"
                      text="Average prompt + context length sent per request (~4 characters = 1 token)."
                    />
                    <InferredBadge show={inferred.has("avgInputTokens")} />
                  </div>
                  <NumericField
                    id={`in-tok-${line.id}`}
                    min={1}
                    max={2_000_000}
                    value={line.avgInputTokens}
                    onCommit={(val) => updateLine(idx, "avgInputTokens", val)}
                    className="tabular-nums mt-1 min-h-[40px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-2 font-mono text-xs text-zinc-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                  />
                </div>

                <div>
                  <div className="flex items-center">
                    <label
                      htmlFor={`out-tok-${line.id}`}
                      className="text-xs font-medium text-zinc-800"
                    >
                      Output Tokens / Call
                    </label>
                    <FieldTooltip
                      label="Output Tokens per Call"
                      text="Average tokens generated in the model's reply per request."
                    />
                    <InferredBadge show={inferred.has("avgOutputTokens")} />
                  </div>
                  <NumericField
                    id={`out-tok-${line.id}`}
                    min={1}
                    max={500_000}
                    value={line.avgOutputTokens}
                    onCommit={(val) => updateLine(idx, "avgOutputTokens", val)}
                    className="tabular-nums mt-1 min-h-[40px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-2 font-mono text-xs text-zinc-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
                  />
                </div>

                <div className="py-1">
                  <div className="flex items-center">
                    <label
                      htmlFor={`prefix-${line.id}`}
                      className="text-xs font-medium text-zinc-800"
                    >
                      Repeated Prefix (
                      <span className="tabular-nums font-mono">
                        {Math.round(line.repeatedPrefixPct * 100)}%
                      </span>
                      )
                    </label>
                    <FieldTooltip
                      label="Repeated Prefix Percentage"
                      text="Portion of your input (system prompt, docs, examples) identical across calls. Unlocks 50–90% prompt caching discounts when ≥ 1,024 tokens."
                    />
                    <InferredBadge show={inferred.has("repeatedPrefixPct")} />
                  </div>
                  <p
                    className={`mt-0.5 text-xs ${
                      line.repeatedPrefixPct === 0
                        ? "font-medium text-amber-800"
                        : "text-zinc-700"
                    }`}
                  >
                    {line.repeatedPrefixPct === 0
                      ? "Missed lever: 0% cached prefix (enable if system prompt repeats)"
                      : "Reused system prompt & docs (prompt caching)"}
                  </p>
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
                    className="mt-2 h-2 w-full cursor-pointer accent-emerald-700"
                  />
                </div>

                <div className="py-1">
                  <div className="flex items-center">
                    <label
                      htmlFor={`batch-${line.id}`}
                      className="text-xs font-medium text-zinc-800"
                    >
                      Can Wait ≤24h (
                      <span className="tabular-nums font-mono">
                        {Math.round(line.batchablePct * 100)}%
                      </span>
                      )
                    </label>
                    <FieldTooltip
                      label="Batchable Percentage"
                      text="Share of calls that don't need an instant reply (e.g. nightly tagging, evals). Qualifies for 50% Batch or Off-Peak pricing."
                    />
                    <InferredBadge show={inferred.has("batchablePct")} />
                  </div>
                  <p
                    className={`mt-0.5 text-xs ${
                      line.batchablePct === 0
                        ? "font-medium text-amber-800"
                        : "text-zinc-700"
                    }`}
                  >
                    {line.batchablePct === 0
                      ? "Missed lever: 0% batchable (async jobs save 50%)"
                      : "Async jobs eligible for 50% batch discount"}
                  </p>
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
                    className="mt-2 h-2 w-full cursor-pointer accent-emerald-700"
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-4">
        <button
          type="button"
          onClick={addLine}
          className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3.5 py-2 text-xs font-semibold text-zinc-800 hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-zinc-400"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Workload Line
        </button>

        <button
          type="button"
          onClick={onCalculate}
          disabled={calculating}
          className="btn-press inline-flex min-h-[40px] items-center justify-center rounded-md bg-emerald-700 px-5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 disabled:opacity-60"
        >
          {calculating ? "Saving Share Link..." : "Save & Copy Share Link →"}
        </button>
      </div>

      {slug ? (
        <div
          role="status"
          aria-live="polite"
          className="animate-enter mt-4 flex flex-wrap items-center justify-between gap-3 rounded-md border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-950"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">Shareable report ready:</span>
            <Link
              href={`/r/${slug}`}
              className="font-mono font-semibold text-emerald-900 underline"
            >
              /r/{slug}
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyShareLink}
              className="btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-emerald-700 bg-white px-3 py-1.5 font-semibold text-emerald-950 hover:bg-emerald-100"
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
              className="btn-press inline-flex min-h-[36px] items-center gap-1 rounded-md bg-emerald-800 px-3 py-1.5 font-semibold text-white hover:bg-emerald-900"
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
