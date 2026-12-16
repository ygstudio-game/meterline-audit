import { EmbedCalculator } from "@/components/EmbedCalculator";

export default function EmbedPage() {
  const siteUrl =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://meterline-audit.vercel.app";

  return (
    <main className="bg-transparent p-2">
      <EmbedCalculator siteUrl={siteUrl} />
    </main>
  );
}

