import { MeterlineClientApp } from "@/components/MeterlineClientApp";

export default function HomePage() {
  const aiEnabled =
    process.env.ENABLE_AI_INTAKE !== "false" &&
    Boolean(process.env.OPENAI_API_KEY);

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-8 space-y-2">
        <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900">
          Meterline Audit · Free LLM Cost Optimizer
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
          Stop overpaying 60% on LLM APIs.
        </h1>
        <p className="max-w-2xl text-sm text-slate-600 sm:text-base">
          Audit your monthly spend across OpenAI, Anthropic, Gemini, Mistral, DeepSeek, and Groq—with zero double-counting and deterministic 5-stage math.
        </p>
      </header>

      <MeterlineClientApp aiEnabled={aiEnabled} />

      <footer className="mt-12 border-t border-slate-200 pt-6 text-xs text-slate-500">
        Built by Meterline · Prices verified Dec 2026 against official provider rate cards.
      </footer>
    </main>
  );
}
