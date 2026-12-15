"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { FixSnippet } from "@/lib/cost-engine/types";

export function FixSnippetCard({ snippet }: { snippet: FixSnippet }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(snippet.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-950 p-5 text-slate-100 shadow-xs">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="rounded bg-teal-900/70 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-teal-300">
            #1 Lever: {snippet.lever}
          </span>
          <h3 className="mt-1.5 text-sm font-semibold text-white">
            {snippet.title}
          </h3>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800"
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

      <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-xs leading-relaxed text-slate-200">
        <code>{snippet.code}</code>
      </pre>
    </div>
  );
}

