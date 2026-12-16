"use client";

import { useEffect, useMemo, useState } from "react";
import { calculateAudit } from "@/lib/cost-engine";
import type { WorkloadLine } from "@/lib/cost-engine/types";
import { WORKLOAD_PRESETS } from "@/lib/intake/presets";
import { PlainEnglishBox } from "./PlainEnglishBox";
import { ResultsView } from "./ResultsView";
import { WorkloadForm } from "./WorkloadForm";

const STORAGE_KEY = "meterline-audit-state-v1";

interface MeterlineClientAppProps {
  aiEnabled: boolean;
}

export function MeterlineClientApp({ aiEnabled }: MeterlineClientAppProps) {
  const [lines, setLines] = useState<WorkloadLine[]>(
    WORKLOAD_PRESETS[0].lines,
  );
  const [inferredFields, setInferredFields] = useState<
    Record<string, string[]>
  >({});
  const [hydrated, setHydrated] = useState(false);

  const [slug, setSlug] = useState<string | null>(null);
  const [calculating, setCalculating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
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
  }, []);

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

  // Instant 60fps deterministic audit preview on load & every edit
  const liveAudit = useMemo(() => calculateAudit(lines), [lines]);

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
          .catch(() => {});
      }
      return nextSlug;
    } catch {
      setErrorMsg("Network error saving audit. Please try again.");
      return null;
    } finally {
      setCalculating(false);
    }
  }

  return (
    <div className="space-y-6">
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

      <ResultsView
        initialLines={lines}
        initialAudit={liveAudit}
        slug={slug}
        onSaveUpdated={async (updatedLines) => {
          setLines(updatedLines);
          return saveShareableAudit(updatedLines);
        }}
      />
    </div>
  );
}
