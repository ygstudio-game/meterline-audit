"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { generateFixSnippet } from "@/lib/cost-engine/snippets";
import type { FixSnippet, LineAuditResult } from "@/lib/cost-engine/types";

export function FixSnippetCard({
  snippet,
  lines,
}: {
  snippet: FixSnippet;
  lines?: LineAuditResult[];
}) {
  const [copied, setCopied] = useState(false);
  const [selectedLineId, setSelectedLineId] = useState<string>("top");

  const activeSnippet =
    selectedLineId !== "top" && lines
      ? (() => {
          const found = lines.find((l) => l.line.id === selectedLineId);
          return found ? generateFixSnippet([found]) : snippet;
        })()
      : snippet;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeSnippet.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-5 text-zinc-100">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="rounded-md bg-emerald-950 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-emerald-300">
            #1 Lever: {activeSnippet.lever}
          </span>
          <h3 className="mt-1.5 text-sm font-semibold text-white">
            {activeSnippet.title}
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {lines && lines.length > 1 ? (
            <>
              <label htmlFor="fix-snippet-line" className="sr-only">
                Select workload line for code fix
              </label>
              <select
                id="fix-snippet-line"
                value={selectedLineId}
                onChange={(e) => setSelectedLineId(e.target.value)}
                className="min-h-[36px] rounded-md border border-zinc-700 bg-zinc-900 px-2.5 py-1.5 text-xs text-zinc-100 focus:border-emerald-500 focus:outline-none"
              >
                <option value="top">Overall #1 Lever</option>
                {lines.map((l) => (
                  <option key={l.line.id} value={l.line.id}>
                    {l.line.label}
                  </option>
                ))}
              </select>
            </>
          ) : null}

          <button
            type="button"
            onClick={handleCopy}
            className="btn-press inline-flex min-h-[36px] items-center gap-1.5 rounded-md border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs font-medium text-zinc-100 hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Fix
              </>
            )}
          </button>
        </div>
      </div>

      <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-md bg-zinc-900 p-3 font-mono text-xs leading-relaxed text-zinc-200">
        <code>{activeSnippet.code}</code>
      </pre>

      <p className="mt-2.5 text-xs text-zinc-400">
        Prerequisite: official provider SDK (<code className="font-mono text-zinc-200">openai</code>,{" "}
        <code className="font-mono text-zinc-200">@anthropic-ai/sdk</code>, or{" "}
        <code className="font-mono text-zinc-200">@google/genai</code>). Test in staging or compare outputs in Live Spot-Check below before deploying.
      </p>
    </div>
  );
}
