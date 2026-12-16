import { MeterlineClientApp } from "@/components/MeterlineClientApp";

export default function HomePage() {
  const aiEnabled =
    process.env.ENABLE_AI_INTAKE !== "false" &&
    Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);

  return (
    <div className="min-h-screen">
      <nav
        aria-label="Primary"
        className="border-b border-slate-200 bg-white"
      >
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs bg-teal-700"
              aria-hidden="true"
            />
            <span className="text-sm font-bold tracking-tight text-slate-900">
              Meterline Audit
            </span>
          </div>
          <div className="flex items-center gap-3 text-xs font-medium text-slate-600">
            <span>Dec 2026 Official Rates</span>
            <span aria-hidden="true" className="text-slate-300">
              |
            </span>
            <span className="text-teal-800">100% Deterministic Math</span>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
        <header className="mb-8 space-y-2.5">
          <h1 className="text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Stop overpaying on LLM APIs. Audit your stack in 30 seconds.
          </h1>
          <p className="max-w-2xl text-pretty text-sm leading-relaxed text-slate-600 sm:text-base">
            Calculate exact monthly savings across OpenAI, Anthropic, Gemini,
            Mistral, DeepSeek, and Groq using sequential 5-stage math—with zero
            double-counting.
          </p>
        </header>

        <MeterlineClientApp aiEnabled={aiEnabled} />

        <footer className="mt-14 border-t border-slate-200 pt-6 text-xs text-slate-600">
          Built by Meterline · No login required · All email &amp; company
          details are stripped from public report links.
        </footer>
      </main>
    </div>
  );
}
