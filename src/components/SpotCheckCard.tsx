"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, KeyRound, Play } from "lucide-react";
import { getModelById, MODEL_CATALOG } from "@/lib/cost-engine/models";
import type { LineAuditResult, ProviderId } from "@/lib/cost-engine/types";
import type { SpotCheckResponse } from "@/lib/spot-check/runner";

interface SpotCheckCardProps {
  lines: LineAuditResult[];
}

const PROVIDERS: Array<{ id: ProviderId; label: string; placeholder: string }> = [
  { id: "openai", label: "OpenAI", placeholder: "sk-..." },
  { id: "anthropic", label: "Anthropic", placeholder: "sk-ant-..." },
  { id: "google", label: "Google Gemini", placeholder: "AIza..." },
  { id: "mistral", label: "Mistral", placeholder: "mistral key..." },
  { id: "deepseek", label: "DeepSeek", placeholder: "sk-..." },
  { id: "groq", label: "Groq", placeholder: "gsk_..." },
];

const SAMPLE_PROMPT =
  "Classify this customer message into one category (billing, bug, feature_request) and reply with valid JSON only: 'We were charged twice on invoice #4091 yesterday.'";

export function SpotCheckCard({ lines }: SpotCheckCardProps) {
  const firstLine = lines[0];
  const [selectedLineId, setSelectedLineId] = useState(
    firstLine?.line.id ?? "",
  );
  const activeLine =
    lines.find((l) => l.line.id === selectedLineId) ?? firstLine;

  const [currentModelId, setCurrentModelId] = useState(
    activeLine?.currentModel.id ?? "gpt-6.3-astra",
  );
  const [recommendedModelId, setRecommendedModelId] = useState(
    activeLine?.recommendedModel.id ?? "gpt-6.2-sol",
  );

  useEffect(() => {
    if (activeLine) {
      setCurrentModelId(activeLine.currentModel.id);
      setRecommendedModelId(activeLine.recommendedModel.id);
    }
  }, [activeLine]);

  const [prompt, setPrompt] = useState("");
  const [showByok, setShowByok] = useState(false);
  const [byokKeys, setByokKeys] = useState<Partial<Record<ProviderId, string>>>(
    {},
  );
  const [currentByokModel, setCurrentByokModel] = useState("");
  const [recommendedByokModel, setRecommendedByokModel] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SpotCheckResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const currentSpec = getModelById(currentModelId);
  const recSpec = getModelById(recommendedModelId);

  async function handleRun(e: React.FormEvent) {
    e.preventDefault();
    if (prompt.trim().length < 10 || loading) return;
    setLoading(true);
    setErrorMsg(null);
    setResult(null);

    const currentKey = currentSpec
      ? byokKeys[currentSpec.provider]?.trim()
      : undefined;
    const recKey = recSpec ? byokKeys[recSpec.provider]?.trim() : undefined;

    try {
      const res = await fetch("/api/spot-check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          currentModelId,
          recommendedModelId,
          currentApiKey: currentKey || undefined,
          recommendedApiKey: recKey || undefined,
          currentByokModel: currentByokModel.trim() || undefined,
          recommendedByokModel: recommendedByokModel.trim() || undefined,
        }),
      });
      const data = (await res.json()) as SpotCheckResponse & {
        message?: string;
      };
      if (!res.ok) {
        setErrorMsg(data.message ?? "Could not run spot-check.");
        return;
      }
      if (!data.ok) {
        setErrorMsg(data.message);
        return;
      }
      setResult(data);
    } catch {
      setErrorMsg("Network error running live spot-check.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section
      aria-labelledby="spot-check-heading"
      className="rounded-lg border border-zinc-200 bg-white p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3
            id="spot-check-heading"
            className="text-sm font-semibold text-zinc-950"
          >
            Live Prompt Spot-Check
          </h3>
          <p className="text-xs text-zinc-700">
            Test one prompt live on Gemini tiers (priced at{" "}
            {currentSpec?.name ?? currentModelId} vs.{" "}
            {recSpec?.name ?? recommendedModelId} rates) · Capped at 5/day
          </p>
        </div>

        <button
          type="button"
          onClick={() => setPrompt(SAMPLE_PROMPT)}
          className="btn-press inline-flex min-h-[36px] items-center rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50"
        >
          Load Sample Prompt
        </button>
      </div>

      {/* Line & Model Pair Selector */}
      <div className="mt-3 grid grid-cols-1 gap-3 bg-zinc-50 p-3 sm:grid-cols-3">
        {lines.length > 1 ? (
          <div>
            <label
              htmlFor="spot-line-select"
              className="block text-xs font-medium text-zinc-800"
            >
              Workload Line
            </label>
            <select
              id="spot-line-select"
              value={activeLine?.line.id ?? ""}
              onChange={(e) => setSelectedLineId(e.target.value)}
              className="mt-1 min-h-[36px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
            >
              {lines.map((l) => (
                <option key={l.line.id} value={l.line.id}>
                  {l.line.label}
                </option>
              ))}
            </select>
          </div>
        ) : null}

        <div>
          <label
            htmlFor="spot-current-model"
            className="block text-xs font-medium text-zinc-800"
          >
            Current Model
          </label>
          <select
            id="spot-current-model"
            value={currentModelId}
            onChange={(e) => setCurrentModelId(e.target.value)}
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
            htmlFor="spot-rec-model"
            className="block text-xs font-medium text-zinc-800"
          >
            Recommended Model
          </label>
          <select
            id="spot-rec-model"
            value={recommendedModelId}
            onChange={(e) => setRecommendedModelId(e.target.value)}
            className="mt-1 min-h-[36px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900"
          >
            {MODEL_CATALOG.map((m) => (
              <option key={m.id} value={m.id}>
                {m.providerLabel}: {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <form onSubmit={handleRun} className="mt-3 space-y-3">
        <label htmlFor="spot-check-prompt" className="sr-only">
          Paste a single prompt to spot-check
        </label>
        <textarea
          id="spot-check-prompt"
          rows={3}
          maxLength={600}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Paste one real prompt from your app (max 600 chars)..."
          className="w-full rounded-md border border-zinc-300 bg-zinc-50 px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-emerald-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="tabular-nums text-xs text-zinc-700">
              {prompt.length}/600 chars · Max 512 output tokens
            </span>
            <button
              type="button"
              onClick={() => setShowByok((prev) => !prev)}
              aria-expanded={showByok}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800 hover:underline"
            >
              <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
              {showByok
                ? "Hide BYOK Keyring"
                : "Optional: Use Your Own API Keys (All 6 Providers)"}
            </button>
          </div>
          <button
            type="submit"
            disabled={loading || prompt.trim().length < 10}
            className="btn-press inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {loading ? "Running..." : "Compare Side-by-Side"}
          </button>
        </div>

        {showByok ? (
          <div className="animate-enter space-y-3 bg-zinc-50 p-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {PROVIDERS.map((p) => (
                <div key={p.id}>
                  <label
                    htmlFor={`byok-key-${p.id}`}
                    className="block text-xs font-medium text-zinc-800"
                  >
                    {p.label} API Key
                  </label>
                  <input
                    id={`byok-key-${p.id}`}
                    type="password"
                    autoComplete="off"
                    value={byokKeys[p.id] ?? ""}
                    onChange={(e) =>
                      setByokKeys((prev) => ({ ...prev, [p.id]: e.target.value }))
                    }
                    placeholder={p.placeholder}
                    className="mt-1 min-h-[36px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-emerald-700 focus:outline-none"
                  />
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-zinc-200 pt-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="byok-current-model"
                  className="block text-xs font-medium text-zinc-800"
                >
                  Current Model ID Override (optional)
                </label>
                <input
                  id="byok-current-model"
                  type="text"
                  value={currentByokModel}
                  onChange={(e) => setCurrentByokModel(e.target.value)}
                  placeholder={`Default: ${currentModelId}`}
                  className="mt-1 min-h-[36px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-800 placeholder:text-zinc-500 focus:border-emerald-700 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="byok-rec-model"
                  className="block text-xs font-medium text-zinc-800"
                >
                  Recommended Model ID Override (optional)
                </label>
                <input
                  id="byok-rec-model"
                  type="text"
                  value={recommendedByokModel}
                  onChange={(e) => setRecommendedByokModel(e.target.value)}
                  placeholder={`Default: ${recommendedModelId}`}
                  className="mt-1 min-h-[36px] w-full rounded-md border border-zinc-300 bg-white px-2.5 py-1.5 font-mono text-xs text-zinc-800 placeholder:text-zinc-500 focus:border-emerald-700 focus:outline-none"
                />
              </div>
            </div>

            <p className="text-xs text-zinc-700">
              Server only holds a Gemini demo key; paste your own provider key
              above to run non-Gemini models directly. Keys stay in React memory
              only and are never saved, persisted, or logged.
            </p>
          </div>
        ) : null}
      </form>

      {errorMsg ? (
        <div
          role="alert"
          className="animate-enter mt-3 flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950"
        >
          <AlertTriangle
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-800"
            aria-hidden="true"
          />
          <span>{errorMsg}</span>
        </div>
      ) : null}

      {result && result.ok ? (
        <div className="animate-enter mt-4 space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="bg-zinc-50 p-3.5">
              <div className="flex items-center justify-between gap-2 border-b border-zinc-200 pb-2">
                <span className="text-xs font-semibold text-zinc-900">
                  {result.current.label}
                </span>
                <span className="tabular-nums font-mono text-xs text-zinc-700">
                  {result.current.latencyMs}ms · $
                  {result.current.estimatedCallUsd.toFixed(6)}
                </span>
              </div>
              <pre className="mt-2 max-h-44 overflow-y-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-zinc-800">
                {result.current.text}
              </pre>
            </div>

            <div className="bg-emerald-50/70 p-3.5">
              <div className="flex items-center justify-between gap-2 border-b border-emerald-200 pb-2">
                <span className="text-xs font-semibold text-emerald-950">
                  {result.recommended.label}
                </span>
                <span className="tabular-nums font-mono text-xs font-semibold text-emerald-900">
                  {result.recommended.latencyMs}ms · $
                  {result.recommended.estimatedCallUsd.toFixed(6)}
                </span>
              </div>
              <pre className="mt-2 max-h-44 overflow-y-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-zinc-900">
                {result.recommended.text}
              </pre>
            </div>
          </div>

          <p className="text-xs text-zinc-700">{result.note}</p>
        </div>
      ) : null}
    </section>
  );
}
