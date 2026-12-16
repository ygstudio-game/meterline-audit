"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Share2, Check, SlidersHorizontal } from "lucide-react";
import { calculateAudit } from "@/lib/cost-engine";
import type { AuditResult, WorkloadLine } from "@/lib/cost-engine/types";
import { FixSnippetCard } from "./FixSnippetCard";
import { LeadCaptureCard } from "./LeadCaptureCard";
import { ModelComparisonTable } from "./ModelComparisonTable";
import { WasteWaterfall } from "./WasteWaterfall";

interface ResultsViewProps {
  initialLines: WorkloadLine[];
  initialAudit: AuditResult;
  slug: string | null;
  isPublicShare?: boolean;
  onSaveUpdated?: (lines: WorkloadLine[]) => Promise<string | null>;
}

function fmtUsd(val: number): string {
  if (val >= 1000) return `$${Math.round(val).toLocaleString("en-US")}`;
  return `$${val.toFixed(2)}`;
}

const GRADE_COLORS: Record<string, string> = {
  A: "bg-emerald-50 text-emerald-950 border-emerald-300",
  B: "bg-teal-50 text-teal-950 border-teal-300",
  C: "bg-amber-50 text-amber-950 border-amber-300",
  D: "bg-orange-50 text-orange-950 border-orange-300",
  F: "bg-rose-50 text-rose-950 border-rose-300",
};

export function ResultsView({
  initialLines,
  initialAudit,
  slug,
  isPublicShare = false,
  onSaveUpdated,
}: ResultsViewProps) {
  const [prefixOverridePct, setPrefixOverridePct] = useState<number | null>(
    null,
  );
  const [batchOverridePct, setBatchOverridePct] = useState<number | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const isPreviewModified =
    prefixOverridePct !== null || batchOverridePct !== null;

  const previewLines = useMemo(() => {
    if (!isPreviewModified) return initialLines;
    return initialLines.map((l) => ({
      ...l,
      repeatedPrefixPct:
        prefixOverridePct !== null ? prefixOverridePct : l.repeatedPrefixPct,
      batchablePct:
        batchOverridePct !== null ? batchOverridePct : l.batchablePct,
    }));
  }, [initialLines, isPreviewModified, prefixOverridePct, batchOverridePct]);

  const audit = useMemo(
    () => (isPreviewModified ? calculateAudit(previewLines) : initialAudit),
    [isPreviewModified, previewLines, initialAudit],
  );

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
    <div className="space-y-6">
      {/* Headline Receipt Banner */}
      <section
        aria-label="Audit Summary"
        className="rounded-lg border border-slate-200 bg-white p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="grid flex-1 grid-cols-1 gap-6 sm:grid-cols-3">
            <div>
              <p className="text-xs font-medium text-slate-600">
                Current Monthly Spend
              </p>
              <p className="tabular-nums mt-1 font-mono text-2xl font-bold text-slate-900 sm:text-3xl">
                {fmtUsd(audit.totalBaselineMonthlyUsd)}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-600">
                Optimized Monthly Spend
              </p>
              <p className="tabular-nums mt-1 font-mono text-2xl font-bold text-teal-800 sm:text-3xl">
                {fmtUsd(audit.totalFinalMonthlyUsd)}
              </p>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-600">
                Annual Savings
              </p>
              <p className="tabular-nums mt-1 font-mono text-2xl font-bold text-emerald-800 sm:text-3xl">
                {fmtUsd(audit.annualSavingsUsd)}/yr
              </p>
              <p className="mt-0.5 text-xs text-slate-600">
                {(audit.savingsPct * 100).toFixed(1)}% reduction (incl. Meterline 20%)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`flex h-16 w-16 flex-col items-center justify-center rounded-lg border ${GRADE_COLORS[audit.efficiencyGrade] ?? GRADE_COLORS.C}`}
            >
              <span className="text-[10px] font-semibold uppercase tracking-wider">
                Grade
              </span>
              <span className="tabular-nums font-mono text-2xl font-extrabold leading-none">
                {audit.efficiencyGrade}
              </span>
            </div>

            {slug ? (
              <div className="flex flex-col gap-1.5">
                <button
                  type="button"
                  onClick={copyShareUrl}
                  className="btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50"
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
                    className="text-center text-xs font-medium text-teal-800 hover:underline"
                  >
                    Open /r/{slug} →
                  </Link>
                ) : null}
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* 60fps Client-Side Sensitivity Sliders */}
      {!isPublicShare ? (
        <section
          aria-label="What-if Sensitivity Sliders"
          className="rounded-lg border border-slate-200 bg-white p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <SlidersHorizontal
                className="h-4 w-4 text-teal-700"
                aria-hidden="true"
              />
              <h3 className="text-xs font-semibold text-slate-900">
                Live What-If Simulator (60fps Client-Side)
              </h3>
            </div>
            {isPreviewModified ? (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-amber-900">
                  Preview only — save to update share link
                </span>
                {onSaveUpdated ? (
                  <button
                    type="button"
                    onClick={() => onSaveUpdated(previewLines)}
                    className="btn-press rounded-md bg-teal-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    Save Updated Link
                  </button>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="sim-prefix"
                className="block text-xs font-medium text-slate-700"
              >
                Simulate Static Prefix Share:{" "}
                <span className="tabular-nums font-mono">
                  {Math.round(
                    (prefixOverridePct ?? initialLines[0]?.repeatedPrefixPct ?? 0) *
                      100,
                  )}
                  %
                </span>
              </label>
              <input
                id="sim-prefix"
                type="range"
                min={0}
                max={100}
                value={Math.round(
                  (prefixOverridePct ?? initialLines[0]?.repeatedPrefixPct ?? 0) *
                    100,
                )}
                onChange={(e) => setPrefixOverridePct(Number(e.target.value) / 100)}
                className="mt-2 h-2 w-full cursor-pointer accent-teal-700"
              />
            </div>

            <div>
              <label
                htmlFor="sim-batch"
                className="block text-xs font-medium text-slate-700"
              >
                Simulate Async Batchable Share:{" "}
                <span className="tabular-nums font-mono">
                  {Math.round(
                    (batchOverridePct ?? initialLines[0]?.batchablePct ?? 0) * 100,
                  )}
                  %
                </span>
              </label>
              <input
                id="sim-batch"
                type="range"
                min={0}
                max={100}
                value={Math.round(
                  (batchOverridePct ?? initialLines[0]?.batchablePct ?? 0) * 100,
                )}
                onChange={(e) => setBatchOverridePct(Number(e.target.value) / 100)}
                className="mt-2 h-2 w-full cursor-pointer accent-teal-700"
              />
            </div>
          </div>
        </section>
      ) : null}

      {/* Waste Waterfall + Copy-Paste Fix Snippet */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <WasteWaterfall
          baselineMonthlyUsd={audit.totalBaselineMonthlyUsd}
          finalMonthlyUsd={audit.totalFinalMonthlyUsd}
          levers={audit.levers}
        />
        <FixSnippetCard snippet={audit.topFixSnippet} />
      </div>

      {/* Per-Line Breakdown + Top 3 Models */}
      <div className="space-y-4">
        {audit.lines.map((lineResult) => (
          <ModelComparisonTable key={lineResult.line.id} lineResult={lineResult} />
        ))}
      </div>

      {/* Lead Capture (Only shown AFTER user sees results) */}
      {!isPublicShare ? (
        <LeadCaptureCard
          slug={slug}
          monthlySavingsUsd={audit.totalMonthlySavingsUsd}
          onEnsureSaved={
            onSaveUpdated ? () => onSaveUpdated(previewLines) : undefined
          }
        />
      ) : null}
    </div>
  );
}
