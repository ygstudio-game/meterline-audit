import { MeterlineClientApp } from "@/components/MeterlineClientApp";

export default function HomePage() {
  const aiEnabled =
    process.env.ENABLE_AI_INTAKE !== "false" &&
    Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      <MeterlineClientApp aiEnabled={aiEnabled} />
    </div>
  );
}
