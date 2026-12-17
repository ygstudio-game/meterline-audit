import { MeterlineClientApp } from "@/components/MeterlineClientApp";
import { getPublicReportBySlug } from "@/lib/reports/public-report";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ remix?: string }>;
}) {
  const aiEnabled =
    process.env.ENABLE_AI_INTAKE !== "false" &&
    Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);

  const { remix } = await searchParams;
  const remixReport =
    remix && /^[a-zA-Z0-9_-]{4,32}$/.test(remix)
      ? await getPublicReportBySlug(remix).catch(() => null)
      : null;

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      <MeterlineClientApp
        aiEnabled={aiEnabled}
        initialLines={remixReport?.lines ?? null}
      />
    </div>
  );
}
