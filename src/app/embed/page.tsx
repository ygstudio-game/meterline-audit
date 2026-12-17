import { EmbedCalculator } from "@/components/EmbedCalculator";
import { getSiteUrl } from "@/lib/site-url";

export default function EmbedPage() {
  const siteUrl = getSiteUrl();

  return (
    <main className="bg-transparent p-2">
      <EmbedCalculator siteUrl={siteUrl} />
    </main>
  );
}

