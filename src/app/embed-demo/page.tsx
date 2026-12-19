import Link from "next/link";
import { ArrowLeft, Code2 } from "lucide-react";
import { EmbedScriptSlot } from "@/components/EmbedScriptSlot";
import { getSiteUrl } from "@/lib/site-url";

export const metadata = {
  title: "Live Blog Embed Demo | Meterline Audit",
  description:
    "See the 1-line Meterline Audit <script> widget running inside an engineering blog post.",
};

export default function EmbedDemoPage() {
  const siteUrl = getSiteUrl();
  const snippet = `<script src="${siteUrl}/embed.js"></script>`;

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-zinc-950">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-zinc-800 hover:text-emerald-800"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Meterline Audit
          </Link>
          <span className="inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-900">
            <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
            Live &lt;script&gt; Embed Demo
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <article className="rounded-lg border border-zinc-200 bg-white p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
            Example Engineering Blog Post
          </p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-zinc-950">
            How to Size Your LLM API Bill Without Double-Counting Discounts
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-zinc-700">
            Most teams pick a frontier model at launch and leave it on every
            endpoint, including simple classification and extraction jobs. When
            you audit your stack, remember that model downgrades, prompt
            caching, and batching apply sequentially against the remaining bill.
          </p>

          <div className="mt-5 rounded-md border border-zinc-200 bg-zinc-950 p-3.5 text-xs text-zinc-100">
            <p className="mb-1.5 text-zinc-400">
              Drop this single tag into any blog post or docs page:
            </p>
            <code className="block overflow-x-auto font-mono text-emerald-300">
              {snippet}
            </code>
          </div>

          <p className="mt-6 text-sm leading-relaxed text-zinc-700">
            Below is the live auto-resizing widget rendered directly by{" "}
            <code className="rounded bg-zinc-100 px-1.5 py-0.5 font-mono text-xs text-zinc-900">
              /embed.js
            </code>
            . Change the model, workload type, or monthly requests to test it
            inline:
          </p>

          <EmbedScriptSlot />

          <p className="text-xs text-zinc-600">
            Need multi-line workloads, CSV import, or a shareable{" "}
            <code className="font-mono text-zinc-800">/r/[slug]</code> receipt?{" "}
            <Link href="/" className="font-semibold text-emerald-800 hover:underline">
              Open the full Meterline Audit &rarr;
            </Link>
          </p>
        </article>
      </main>
    </div>
  );
}

