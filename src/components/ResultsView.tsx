"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Share2, Check } from "lucide-react";
import { calculateAudit } from "@/lib/cost-engine";
import type { AuditResult, WorkloadLine } from "@/lib/cost-engine/types";
import { FixSnippetCard } from "./FixSnippetCard";
import { LeadCaptureCard } from "./LeadCaptureCard";
import { ModelComparisonTable } from "./ModelComparisonTable";
import { SpotCheckCard } from "./SpotCheckCard";
import { WasteWaterfall } from "./WasteWaterfall";

function fmtUsd(val: number): string {
  if (val >= 1000) return `$${Math.round(val).toLocaleString("en-US")}`;
  return `$${val.toFixed(2)}`;
}

const GRADE_COLORS: Record<string, string> = {
  A: "bg-emerald-50 text-emerald-950 border-emerald-300",
  B: "bg-emerald-50/60 text-emerald-900 border-emerald-200",
  C: "bg-amber-50 text-amber-950 border-amber-300",
  D: "bg-amber-100 text-amber-950 border-amber-400",
  F: "bg-rose-50 text-rose-950 border-rose-300",
};

interface SimulatorState {
  targetLineId: string;
  setTargetLineId: (id: string) => void;
  prefixOverridePct: number | null;
  batchOverridePct: number | null;
  setPrefixOverridePct: (v: number | null) => void;
  setBatchOverridePct: (v: number | null) => void;
  isPreviewModified: boolean;
  previewLines: WorkloadLine[];
  audit: AuditResult;
}

export function useAuditSimulator(
  initialLines: WorkloadLine[],
  initialAudit: AuditResult,
): SimulatorState {
  const [targetLineId, setTargetLineId] = useState<string>("all");
  const [prefixOverridePct, setPrefixOverridePct] = useState<number | null>(
    null,
  );
  const [batchOverridePct, setBatchOverridePct] = useState<number | null>(null);

  const isPreviewModified =
    prefixOverridePct !== null || batchOverridePct !== null;

  const previewLines = useMemo(() => {
    if (!isPreviewModified) return initialLines;
    return initialLines.map((l) => {
      if (targetLineId !== "all" && l.id !== targetLineId) return l;
      return {
        ...l,
        repeatedPrefixPct:
          prefixOverridePct !== null ? prefixOverridePct : l.repeatedPrefixPct,
        batchablePct:
          batchOverridePct !== null ? batchOverridePct : l.batchablePct,
      };
    });
  }, [
    initialLines,
    isPreviewModified,
    targetLineId,
    prefixOverridePct,
    batchOverridePct,
  ]);

  const audit = useMemo(
    () => (isPreviewModified ? calculateAudit(previewLines) : initialAudit),
    [isPreviewModified, previewLines, initialAudit],
  );

  return {
    targetLineId,
    setTargetLineId,
    prefixOverridePct,
    batchOverridePct,
    setPrefixOverridePct,
    setBatchOverridePct,
    isPreviewModified,
    previewLines,
    audit,
  };
}

interface StickyReceiptPanelProps {
  audit: AuditResult;
  initialLines: WorkloadLine[];
  slug: string | null;
  isPublicShare?: boolean;
  simulator?: SimulatorState;
  onSaveUpdated?: (lines: WorkloadLine[]) => Promise<string | null>;
}

export function StickyReceiptPanel({
  audit,
  initialLines,
  slug,
  isPublicShare = false,
  simulator,
  onSaveUpdated,
}: StickyReceiptPanelProps) {
  const [copiedLink, setCopiedLink] = useState(false);

  async function copyShareUrl() {
    if (!slug) return;
    const url = `${window.location.origin}/r/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  }

  return (
    <div className="space-y-4">
      <section
        aria-label="Audit Summary"
        className="rounded-lg border border-zinc-200 bg-white p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-700">
              Projected Annual Savings
            </p>
            <p className="tabular-nums mt-1 font-mono text-3xl font-extrabold leading-none tracking-tight text-emerald-700 sm:text-4xl">
              {fmtUsd(audit.annualSavingsUsd)}
              <span className="text-lg font-bold text-emerald-800">/yr</span>
            </p>
            <p className="tabular-nums mt-1.5 text-xs font-medium leading-snug text-zinc-700">
              Save{" "}
              <span className="font-mono font-semibold text-zinc-950">
                {fmtUsd(audit.totalMonthlySavingsUsd)}/mo
              </span>{" "}
              ({(audit.savingsPct * 100).toFixed(1)}% off · incl. Meterline&nbsp;20%)
            </p>
          </div>

          <div
            title="Efficiency Grade: A (<15% waste) to F (>=75% waste)"
            className={`flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-lg border ${GRADE_COLORS[audit.efficiencyGrade] ?? GRADE_COLORS.C}`}
          >
            <span className="text-xs font-semibold uppercase tracking-wider">
              Grade
            </span>
            <span className="tabular-nums font-mono text-xl font-extrabold leading-none">
              {audit.efficiencyGrade}
            </span>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 border-t border-zinc-200 pt-3">
          <div className="min-w-0">
            <p className="text-xs font-medium leading-snug text-zinc-700">
              Current / Mo
            </p>
            <p className="tabular-nums mt-0.5 font-mono text-lg font-bold leading-tight text-zinc-950">
              {fmtUsd(audit.totalBaselineMonthlyUsd)}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-xs font-medium leading-snug text-zinc-700">
              Optimized / Mo
            </p>
            <p className="tabular-nums mt-0.5 font-mono text-lg font-bold leading-tight text-emerald-800">
              {fmtUsd(audit.totalFinalMonthlyUsd)}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-zinc-100 pt-3">
          <span className="tabular-nums text-xs leading-snug text-zinc-700">
            A &lt;15% · B &lt;35% · C &lt;55% · D &lt;75% · F ≥75% waste
          </span>

          {slug ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={copyShareUrl}
                className="btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    Copied URL
                  </>
                ) : (
                  <>
                    <Share2 className="h-3.5 w-3.5" />
                    Share Report
                  </>
                )}
              </button>
              {!isPublicShare ? (
                <Link
                  href={`/r/${slug}`}
                  className="text-xs font-medium text-emerald-800 hover:underline"
                >
                  Open /r/{slug} →
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>
      </section>

      <WasteWaterfall
        baselineMonthlyUsd={audit.totalBaselineMonthlyUsd}
        finalMonthlyUsd={audit.totalFinalMonthlyUsd}
        levers={audit.levers}
      />

      {!isPublicShare && simulator ? (
        <section
          aria-label="What-if Sensitivity Sliders"
          className="rounded-lg border border-zinc-200 bg-white p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-zinc-950">
                What-If Simulator
              </h3>
              <p className="text-xs text-zinc-700">
                {simulator.targetLineId === "all"
                  ? "Preview changes across all lines before saving"
                  : "Preview changes on selected line before saving"}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {initialLines.length > 1 ? (
                <>
                  <label htmlFor="sim-scope" className="sr-only">
                    Simulator scope
                  </label>
                  <select
                    id="sim-scope"
                    value={simulator.targetLineId}
                    onChange={(e) => {
                      simulator.setTargetLineId(e.target.value);
                      simulator.setPrefixOverridePct(null);
                      simulator.setBatchOverridePct(null);
                    }}
                    className="min-h-[36px] rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs font-medium text-zinc-800"
                  >
                    <option value="all">All Lines</option>
                    {initialLines.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.label}
                      </option>
                    ))}
                  </select>
                </>
              ) : null}
              {simulator.isPreviewModified ? (
                <>
                  <span className="text-xs font-medium text-amber-900">
                    Preview only
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      simulator.setPrefixOverridePct(null);
                      simulator.setBatchOverridePct(null);
                    }}
                    className="btn-press inline-flex min-h-[36px] items-center rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                  >
                    Reset
                  </button>
                  {onSaveUpdated ? (
                    <button
                      type="button"
                      onClick={() => onSaveUpdated(simulator.previewLines)}
                      className="btn-press inline-flex min-h-[36px] items-center rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
                    >
                      Save Updated Link
                    </button>
                  ) : null}
                </>
              ) : null}
            </div>
          </div>

          {(() => {
            const baseLine =
              (simulator.targetLineId === "all"
                ? initialLines[0]
                : initialLines.find((l) => l.id === simulator.targetLineId)) ??
              initialLines[0];
            const prefixPct = Math.round(
              (simulator.prefixOverridePct ?? baseLine?.repeatedPrefixPct ?? 0) *
                100,
            );
            const batchPct = Math.round(
              (simulator.batchOverridePct ?? baseLine?.batchablePct ?? 0) * 100,
            );
            return (
              <div className="mt-3 grid grid-cols-1 gap-3 bg-zinc-50 p-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="sim-prefix"
                    className="block text-xs font-medium leading-snug text-zinc-800"
                  >
                    Repeated Prefix:{" "}
                    <span className="tabular-nums font-mono font-semibold text-zinc-950">
                      {prefixPct}%
                    </span>
                  </label>
                  <input
                    id="sim-prefix"
                    type="range"
                    min={0}
                    max={100}
                    value={prefixPct}
                    onChange={(e) =>
                      simulator.setPrefixOverridePct(Number(e.target.value) / 100)
                    }
                    className="mt-1.5 h-2 w-full cursor-pointer accent-emerald-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor="sim-batch"
                    className="block text-xs font-medium text-zinc-800"
                  >
                    Async Batchable Traffic:{" "}
                    <span className="tabular-nums font-mono font-semibold text-zinc-950">
                      {batchPct}%
                    </span>
                  </label>
                  <input
                    id="sim-batch"
                    type="range"
                    min={0}
                    max={100}
                    value={batchPct}
                    onChange={(e) =>
                      simulator.setBatchOverridePct(Number(e.target.value) / 100)
                    }
                    className="mt-1.5 h-2 w-full cursor-pointer accent-emerald-700"
                  />
                </div>
              </div>
            );
          })()}
        </section>
      ) : null}
    </div>
  );
}

interface DetailedAuditPanelProps {
  audit: AuditResult;
  slug: string | null;
  isPublicShare?: boolean;
  onEnsureSaved?: () => Promise<string | null>;
}

export function DetailedAuditPanel({
  audit,
  slug,
  isPublicShare = false,
  onEnsureSaved,
}: DetailedAuditPanelProps) {
  return (
    <div className="space-y-5">
      <details className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-xs text-zinc-700">
        <summary className="cursor-pointer font-semibold text-zinc-900">
          Calculation methodology: how overlapping savings, quality, and latency are handled
        </summary>
        <ul className="mt-2.5 list-disc space-y-1.5 pl-4 leading-relaxed">
          <li>
            <strong>Zero double-counting:</strong> Each stage applies only to the remaining bill after the previous stage (Model Downgrade &rarr; Routing &rarr; Prompt Caching &rarr; Batch &rarr; Meterline 20%).
          </li>
          <li>
            <strong>Quality &amp; latency guardrails:</strong>{" "}
            <code className="font-mono text-zinc-900">Must stay frontier</code> never downgrades; easy-query routing (50% split) is disabled for{" "}
            <code className="font-mono text-zinc-900">Agentic / Multi-step</code> workloads to avoid cache-switching penalties.
          </li>
          <li>
            <strong>Realistic caching &amp; batching:</strong> Prompt caching assumes a 10:1 read-to-write ratio and requires at least 1,024 repeated prefix tokens. Batch discounts apply only to your async traffic % and never stack on cached tokens for Mistral or Groq.
          </li>
        </ul>
      </details>

      <div className="space-y-4">
        {audit.lines.map((lineResult) => (
          <ModelComparisonTable key={lineResult.line.id} lineResult={lineResult} />
        ))}
      </div>

      <FixSnippetCard snippet={audit.topFixSnippet} lines={audit.lines} />

      {!isPublicShare && audit.lines.length > 0 ? (
        <SpotCheckCard lines={audit.lines} />
      ) : null}

      {!isPublicShare ? (
        <LeadCaptureCard
          slug={slug}
          monthlySavingsUsd={audit.totalMonthlySavingsUsd}
          onEnsureSaved={onEnsureSaved}
        />
      ) : null}
    </div>
  );
}

interface ResultsViewProps {
  initialLines: WorkloadLine[];
  initialAudit: AuditResult;
  slug: string | null;
  isPublicShare?: boolean;
  onSaveUpdated?: (lines: WorkloadLine[]) => Promise<string | null>;
}

export function ResultsView({
  initialLines,
  initialAudit,
  slug,
  isPublicShare = false,
  onSaveUpdated,
}: ResultsViewProps) {
  const simulator = useAuditSimulator(initialLines, initialAudit);

  return (
    <div className="space-y-6">
      <StickyReceiptPanel
        audit={simulator.audit}
        initialLines={initialLines}
        slug={slug}
        isPublicShare={isPublicShare}
        simulator={simulator}
        onSaveUpdated={onSaveUpdated}
      />
      <DetailedAuditPanel
        audit={simulator.audit}
        slug={slug}
        isPublicShare={isPublicShare}
        onEnsureSaved={
          onSaveUpdated ? () => onSaveUpdated(simulator.previewLines) : undefined
        }
      />
    </div>
  );
}
