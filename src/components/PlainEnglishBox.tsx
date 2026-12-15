"use client";

import { useState } from "react";
import { Sparkles, AlertTriangle } from "lucide-react";
import type { WorkloadLine } from "@/lib/cost-engine/types";

interface PlainEnglishBoxProps {
  aiEnabled: boolean;
  onExtracted: (
    lines: WorkloadLine[],
    inferredFields: Record<string, string[]>,
  ) => void;
}

export function PlainEnglishBox({
  aiEnabled,
  onExtracted,
}: PlainEnglishBoxProps) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function handleParse(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() || loading) return;

    setLoading(true);
    setNotice(null);

    try {
      const res = await fetch("/api/parse-workload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim() }),
      });

      const data = await res.json();
      if (!res.ok || data.fallback) {
        setNotice(
          data.message ??
            data.error ??
            "Could not parse automatically. Please adjust the manual form below.",
        );
        return;
      }

      onExtracted(data.data.lines, data.data.inferredFields ?? {});
      setNotice(
        "Fields extracted below. Any value marked 'Inferred' was estimated—review or edit before saving.",
      );
    } catch {
      setNotice(
        "Network error reaching AI parser. Please use the manual form below.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="plain-english-heading"
      className="rounded-lg border border-slate-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-teal-700" aria-hidden="true" />
          <h2
            id="plain-english-heading"
            className="text-sm font-semibold text-slate-900"
          >
            Plain-English Intake (Optional)
          </h2>
        </div>
        <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
          {aiEnabled ? "AI Parser Ready" : "Manual Mode (AI Off)"}
        </span>
      </div>

      <form onSubmit={handleParse} className="mt-3 space-y-3">
        <label htmlFor="plain-english-input" className="sr-only">
          Describe your LLM workload in plain English
        </label>
        <textarea
          id="plain-english-input"
          rows={3}
          maxLength={1500}
          disabled={!aiEnabled || loading}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='e.g. "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets."'
          className="w-full rounded-md border border-slate-300 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-500 focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/20 disabled:cursor-not-allowed disabled:opacity-60"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-600">
            {text.length}/1500 chars · Pre-fills fields for review; cost math
            is 100% deterministic.
          </span>
          <button
            type="submit"
            disabled={!aiEnabled || loading || text.trim().length < 10}
            className="btn-press inline-flex min-h-[40px] items-center gap-2 rounded-md bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Extracting..." : "Extract Fields"}
          </button>
        </div>
      </form>

      {notice ? (
        <div
          role="status"
          aria-live="polite"
          className="animate-enter mt-3 flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-800" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      ) : null}
    </section>
  );
}
