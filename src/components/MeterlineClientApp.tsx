"use client";

import { useEffect, useState } from "react";
import type { AuditResult, WorkloadLine } from "@/lib/cost-engine/types";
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

  const [audit, setAudit] = useState<AuditResult | null>(null);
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

  async function runCalculation(targetLines: WorkloadLine[] = lines) {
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
        setErrorMsg(data.error ?? "Calculation failed.");
        return;
      }
      setAudit(data.audit);
      setSlug(data.slug ?? null);
    } catch {
      setErrorMsg("Network error running audit. Please try again.");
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
        }}
      />

      <WorkloadForm
        lines={lines}
        inferredFields={inferredFields}
        onChange={(nextLines, nextInferred) => {
          setLines(nextLines);
          setInferredFields(nextInferred);
        }}
        onCalculate={() => runCalculation(lines)}
        calculating={calculating}
      />

      {errorMsg ? (
        <p role="alert" className="text-sm font-medium text-rose-700">
          {errorMsg}
        </p>
      ) : null}

      {audit ? (
        <ResultsView
          initialLines={lines}
          initialAudit={audit}
          slug={slug}
          onSaveUpdated={async (updatedLines) => {
            setLines(updatedLines);
            await runCalculation(updatedLines);
          }}
        />
      ) : null}
    </div>
  );
}

