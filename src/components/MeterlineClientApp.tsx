"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Code2, ExternalLink, Share2, Sparkles } from "lucide-react";
import { calculateAudit } from "@/lib/cost-engine";
import type { WorkloadLine } from "@/lib/cost-engine/types";
import { WORKLOAD_PRESETS } from "@/lib/intake/presets";
import { PlainEnglishBox } from "./PlainEnglishBox";
import {
  DetailedAuditPanel,
  StickyReceiptPanel,
  useAuditSimulator,
} from "./ResultsView";
import { WorkloadForm } from "./WorkloadForm";

const STORAGE_KEY = "meterline-audit-state-v1";

interface MeterlineClientAppProps {
  aiEnabled: boolean;
  initialLines?: WorkloadLine[] | null;
}

export function MeterlineClientApp({
  aiEnabled,
  initialLines,
}: MeterlineClientAppProps) {
  const [lines, setLines] = useState<WorkloadLine[]>(
    initialLines && initialLines.length > 0
      ? initialLines
      : WORKLOAD_PRESETS[0].lines,
  );
  const [inferredFields, setInferredFields] = useState<
    Record<string, string[]>
  >({});
  const [hydrated, setHydrated] = useState(false);

  const [slug, setSlug] = useState<string | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [presetIndex, setPresetIndex] = useState(0);
  const [exampleLoadedName, setExampleLoadedName] = useState<string | null>(
    null,
  );
  const [topShareCopied, setTopShareCopied] = useState(false);
  const [embedCopied, setEmbedCopied] = useState(false);

  async function copyEmbedScript() {
    const origin = window.location.origin;
    const snippet = `<script src="${origin}/embed.js"></script>`;
    try {
      await navigator.clipboard.writeText(snippet);
      setEmbedCopied(true);
      setTimeout(() => setEmbedCopied(false), 2000);
    } catch {
      // ignore
    }
  }

  const hasInitialLines = Boolean(initialLines && initialLines.length > 0);

  useEffect(() => {
    if (hasInitialLines) {
      setHydrated(true);
      return;
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          lines?: WorkloadLine[];
          inferredFields?: Record<string, string[]>;
        };
        if (Array.isArray(parsed.lines) && parsed.lines.length > 0) {
          setLines(parsed.lines);
          setInferredFields(parsed.inferredFields ?? {});
        }
      }
    } catch {
      // ignore invalid storage
    } finally {
      setHydrated(true);
    }
  }, [hasInitialLines]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ lines, inferredFields }),
      );
    } catch {
      // ignore storage quota errors
    }
  }, [lines, inferredFields, hydrated]);

  // Instant deterministic audit preview on load & every edit
  const liveAudit = useMemo(() => calculateAudit(lines), [lines]);
  const simulator = useAuditSimulator(lines, liveAudit);

  async function saveShareableAudit(
    targetLines: WorkloadLine[] = lines,
  ): Promise<string | null> {
    setCalculating(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/calculate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines: targetLines }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error ?? "Could not save audit report.");
        return null;
      }
      const nextSlug = (data.slug as string | null) ?? null;
      setSlug(nextSlug);
      if (nextSlug && typeof navigator !== "undefined" && navigator.clipboard) {
        navigator.clipboard
          .writeText(`${window.location.origin}/r/${nextSlug}`)
          .catch(() => { });
      }
      return nextSlug;
    } catch {
      setErrorMsg("Network error saving audit. Please try again.");
      return null;
    } finally {
      setCalculating(false);
    }
  }

  function handleLoadExample() {
    const nextIdx = (presetIndex + 1) % WORKLOAD_PRESETS.length;
    const preset = WORKLOAD_PRESETS[nextIdx];
    setPresetIndex(nextIdx);
    setLines(preset.lines.map((l) => ({ ...l })));
    setInferredFields({});
    setSlug(null);
    setExampleLoadedName(preset.name);
    setTimeout(() => setExampleLoadedName(null), 2200);
  }

  async function handleTopShare() {
    if (slug) {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard
          .writeText(`${window.location.origin}/r/${slug}`)
          .catch(() => { });
      }
      setTopShareCopied(true);
      setTimeout(() => setTopShareCopied(false), 2000);
      return;
    }
    const nextSlug = await saveShareableAudit(simulator.previewLines);
    if (nextSlug) {
      setTopShareCopied(true);
      setTimeout(() => setTopShareCopied(false), 2000);
    }
  }

  return (
    <>
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-600"
              aria-hidden="true"
            />
            <h1 className="text-lg font-bold tracking-tight text-zinc-950">
              Meterline Audit
            </h1>
            <span className="hidden text-xs text-zinc-600 sm:inline">
              | LLM Cost Optimizer
            </span>
            <span className="hidden rounded-md bg-zinc-100 px-2 py-0.5 text-xs font-medium text-zinc-600 xl:inline">
              Dec 2026 Rates · Deterministic Math
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleLoadExample}
              className="btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:border-zinc-400 hover:bg-zinc-50 focus:outline-none focus:ring-2 focus:ring-emerald-700/30"
            >
              <Sparkles className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              {exampleLoadedName
                ? `Loaded: ${exampleLoadedName}`
                : "Load Example Workload"}
            </button>

            <button
              type="button"
              onClick={handleTopShare}
              disabled={calculating}
              className="btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-md bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2 disabled:opacity-60"
            >
              {topShareCopied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Link Copied
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {calculating ? "Saving..." : "Share Report"}
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        <div className="space-y-5">
          {/* Mobile-only instant summary strip so savings are visible above the fold */}
          <div className="flex items-center justify-between rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-3 lg:hidden">
            <div>
              <span className="block text-xs font-semibold uppercase tracking-wide text-emerald-950">
                Live Audit Preview (Grade {simulator.audit.efficiencyGrade})
              </span>
              <span className="tabular-nums font-mono text-base font-bold text-zinc-950">
                Save ${Math.round(simulator.audit.annualSavingsUsd).toLocaleString("en-US")}/yr
              </span>
            </div>
            <a
              href="#audit-receipt"
              className="btn-press inline-flex min-h-[36px] items-center rounded-md bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              View Receipt ↓
            </a>
          </div>

          {/* 60% Left (Builder + Top-3 Models + Fix + Lead) / 40% Sticky Right (Live Receipt + Waterfall + Simulator) */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
            <div className="space-y-5 lg:col-span-7">
              <PlainEnglishBox
                aiEnabled={aiEnabled}
                onExtracted={(newLines, newInferred) => {
                  setLines(newLines);
                  setInferredFields(newInferred);
                  setSlug(null);
                }}
              />

              <WorkloadForm
                lines={lines}
                inferredFields={inferredFields}
                slug={slug}
                onChange={(nextLines, nextInferred) => {
                  setLines(nextLines);
                  setInferredFields(nextInferred);
                  setSlug(null);
                }}
                onCalculate={() => saveShareableAudit(lines)}
                calculating={calculating}
              />

              {errorMsg ? (
                <p role="alert" className="text-sm font-medium text-rose-800">
                  {errorMsg}
                </p>
              ) : null}

              <DetailedAuditPanel
                audit={simulator.audit}
                slug={slug}
                onEnsureSaved={() => saveShareableAudit(simulator.previewLines)}
              />
            </div>

            <aside
              id="audit-receipt"
              aria-label="Live Cost Breakdown"
              className="lg:sticky lg:top-4 lg:col-span-5"
            >
              <StickyReceiptPanel
                audit={simulator.audit}
                initialLines={lines}
                slug={slug}
                simulator={simulator}
                onSaveUpdated={async (updatedLines) => {
                  setLines(updatedLines);
                  return saveShareableAudit(updatedLines);
                }}
              />
            </aside>
          </div>
        </div>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-200 pt-5 text-xs text-zinc-700">
          <span>
            Built by Meterline · No login required · Email &amp; company are
            stripped from public share links.
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/embed-demo"
              className="btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Live Embed Demo
            </Link>
            <button
              type="button"
              onClick={copyEmbedScript}
              className="btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
            >
              {embedCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  Copied &lt;script&gt; Tag
                </>
              ) : (
                <>
                  <Code2 className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                  Embed Widget (&lt;script&gt;)
                </>
              )}
            </button>
          </div>
        </footer>
      </main>
    </>
  );
}
