"use client";

import { useEffect, useMemo, useState } from "react";
import { calculateAudit } from "@/lib/cost-engine";
import { MODEL_CATALOG } from "@/lib/cost-engine/models";
import type {
  QualityRequirement,
  TaskType,
  WorkloadLine,
} from "@/lib/cost-engine/types";
import { NumericField } from "./NumericField";

function fmtUsd(val: number): string {
  if (val >= 1000) return `$${Math.round(val).toLocaleString("en-US")}`;
  return `$${val.toFixed(2)}`;
}

export function EmbedCalculator({ siteUrl }: { siteUrl: string }) {
  const [line, setLine] = useState<WorkloadLine>({
    id: "embed-1",
    label: "Primary LLM Workload",
    modelId: "gpt-6.3-astra",
    requestsPerMonth: 50_000,
    avgInputTokens: 2_500,
    avgOutputTokens: 350,
    taskType: "chat",
    qualityRequirement: "good_enough_is_fine",
    repeatedPrefixPct: 0.4,
    batchablePct: 0.2,
  });

  const audit = useMemo(() => calculateAudit([line]), [line]);

  useEffect(() => {
    let rafId = 0;
    const sendHeight = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const height = document.documentElement.scrollHeight;
        window.parent.postMessage({ type: "meterline-resize", height }, "*");
      });
    };

    sendHeight();
    const observer = new ResizeObserver(sendHeight);
    observer.observe(document.body);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 text-zinc-950">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 pb-3">
        <div className="flex items-center gap-2">
          <span
            className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-600"
            aria-hidden="true"
          />
          <span className="text-sm font-bold tracking-tight">
            Meterline LLM Cost Calculator
          </span>
        </div>
        <a
          href={siteUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-xs font-semibold text-emerald-800 hover:underline"
        >
          Open Full Audit →
        </a>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor="embed-model"
            className="block text-xs font-medium text-zinc-800"
          >
            Current Model
          </label>
          <select
            id="embed-model"
            value={line.modelId}
            onChange={(e) => setLine({ ...line, modelId: e.target.value })}
            className="mt-1 min-h-[36px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
          >
            {MODEL_CATALOG.map((m) => (
              <option key={m.id} value={m.id}>
                {m.providerLabel}: {m.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="embed-task"
            className="block text-xs font-medium text-zinc-800"
          >
            Workload Type
          </label>
          <select
            id="embed-task"
            value={line.taskType}
            onChange={(e) =>
              setLine({ ...line, taskType: e.target.value as TaskType })
            }
            className="mt-1 min-h-[36px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
          >
            <option value="chat">Chat / Assistant</option>
            <option value="classification_extraction">
              Classification / Extraction
            </option>
            <option value="summarisation">Summarisation</option>
            <option value="code_generation">Code Generation</option>
            <option value="rag_qa">RAG / Q&amp;A</option>
            <option value="agentic_multi_step">Agentic / Multi-step</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="embed-reqs"
            className="block text-xs font-medium text-zinc-800"
          >
            Monthly Requests
          </label>
          <NumericField
            id="embed-reqs"
            min={1}
            value={line.requestsPerMonth}
            onCommit={(val) => setLine({ ...line, requestsPerMonth: val })}
            className="tabular-nums mt-1 min-h-[36px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900"
          />
        </div>

        <div>
          <label
            htmlFor="embed-in"
            className="block text-xs font-medium text-zinc-800"
          >
            Input Tokens / Call
          </label>
          <NumericField
            id="embed-in"
            min={1}
            max={2_000_000}
            value={line.avgInputTokens}
            onCommit={(val) => setLine({ ...line, avgInputTokens: val })}
            className="tabular-nums mt-1 min-h-[36px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900"
          />
        </div>

        <div>
          <label
            htmlFor="embed-out"
            className="block text-xs font-medium text-zinc-800"
          >
            Output Tokens / Call
          </label>
          <NumericField
            id="embed-out"
            min={1}
            max={500_000}
            value={line.avgOutputTokens}
            onCommit={(val) => setLine({ ...line, avgOutputTokens: val })}
            className="tabular-nums mt-1 min-h-[36px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900"
          />
        </div>

        <div>
          <label
            htmlFor="embed-quality"
            className="block text-xs font-medium text-zinc-800"
          >
            Quality Bar
          </label>
          <select
            id="embed-quality"
            value={line.qualityRequirement}
            onChange={(e) =>
              setLine({
                ...line,
                qualityRequirement: e.target.value as QualityRequirement,
              })
            }
            className="mt-1 min-h-[36px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
          >
            <option value="must_stay_frontier">Must stay frontier</option>
            <option value="good_enough_is_fine">Good enough is fine</option>
            <option value="cheapest_that_works">Cheapest that works</option>
          </select>
        </div>

        <div>
          <label
            htmlFor="embed-prefix"
            className="block text-xs font-medium text-zinc-800"
          >
            Repeated Prefix (
            <span className="tabular-nums font-mono">
              {Math.round(line.repeatedPrefixPct * 100)}%
            </span>
            )
          </label>
          <input
            id="embed-prefix"
            type="range"
            min={0}
            max={100}
            value={Math.round(line.repeatedPrefixPct * 100)}
            onChange={(e) =>
              setLine({
                ...line,
                repeatedPrefixPct: Number(e.target.value) / 100,
              })
            }
            className="mt-2 h-2 w-full cursor-pointer accent-emerald-700"
          />
        </div>

        <div>
          <label
            htmlFor="embed-batch"
            className="block text-xs font-medium text-zinc-800"
          >
            Can Wait ≤24h (
            <span className="tabular-nums font-mono">
              {Math.round(line.batchablePct * 100)}%
            </span>
            )
          </label>
          <input
            id="embed-batch"
            type="range"
            min={0}
            max={100}
            value={Math.round(line.batchablePct * 100)}
            onChange={(e) =>
              setLine({
                ...line,
                batchablePct: Number(e.target.value) / 100,
              })
            }
            className="mt-2 h-2 w-full cursor-pointer accent-emerald-700"
          />
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3 rounded-md bg-zinc-50 p-3">
        <div>
          <span className="block text-xs text-zinc-700">Current / Mo</span>
          <span className="tabular-nums font-mono text-base font-bold text-zinc-950">
            {fmtUsd(audit.totalBaselineMonthlyUsd)}
          </span>
        </div>
        <div>
          <span className="block text-xs text-zinc-700">Optimized / Mo</span>
          <span className="tabular-nums font-mono text-base font-bold text-emerald-800">
            {fmtUsd(audit.totalFinalMonthlyUsd)}
          </span>
        </div>
        <div>
          <span className="block text-xs text-zinc-700">Annual Savings</span>
          <span className="tabular-nums font-mono text-base font-bold text-emerald-700">
            {fmtUsd(audit.annualSavingsUsd)}/yr
          </span>
        </div>
      </div>
    </div>
  );
}

