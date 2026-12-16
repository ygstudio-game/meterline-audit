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
    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-5 text-zinc-100">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="rounded-md bg-emerald-950 px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-emerald-300">
            #1 Lever: {snippet.lever}
          </span>
          <h3 className="mt-1.5 text-sm font-semibold text-white">
            {snippet.title}
          </h3>
        </div>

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

      <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-md bg-zinc-900 p-3 font-mono text-xs leading-relaxed text-zinc-200">
        <code>{snippet.code}</code>
      </pre>
    </div>
  );
}
