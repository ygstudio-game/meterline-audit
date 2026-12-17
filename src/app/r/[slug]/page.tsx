import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResultsView } from "@/components/ResultsView";
import { getPublicReportBySlug } from "@/lib/reports/public-report";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);

  if (!report) {
    return {
      title: "Report Not Found | Meterline Audit",
    };
  }

  const annualSavings = Math.round(report.result.annualSavingsUsd).toLocaleString(
    "en-US",
  );
  const title = `Meterline Audit: $${annualSavings}/yr Potential LLM Savings (Grade ${report.result.efficiencyGrade})`;
  const description = `${(report.result.savingsPct * 100).toFixed(1)}% reduction across ${report.lines.length} workload line(s) via deterministic model routing, prompt caching, batching, and Meterline capacity.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function PublicReportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const report = await getPublicReportBySlug(slug);

  if (!report) {
    notFound();
  }

  const auditDate = report.createdAt.slice(0, 10);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950">
      <nav aria-label="Primary" className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span
              className="inline-block h-2.5 w-2.5 rounded-xs bg-emerald-600"
              aria-hidden="true"
            />
            <span className="text-sm font-bold tracking-tight text-zinc-950">
              Meterline Audit
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-medium text-zinc-700 sm:inline">
              PII-Free Public Receipt · #{report.slug}
            </span>
            <Link
              href={`/?remix=${encodeURIComponent(report.slug)}`}
              className="btn-press inline-flex min-h-[36px] items-center rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-800 hover:bg-zinc-50"
            >
              Remix in Calculator
            </Link>
            <Link
              href="/"
              className="btn-press inline-flex min-h-[36px] items-center rounded-md bg-emerald-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
            >
              Audit Your Stack →
            </Link>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <header className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-zinc-600">
              <span>RECEIPT #{report.slug}</span>
              <span aria-hidden="true">·</span>
              <span>{auditDate}</span>
            </div>
            <h1 className="mt-1.5 text-balance text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl">
              LLM Cost Optimization Audit
            </h1>
            <p className="mt-1 text-xs text-zinc-600">
              Email and company details are stripped from public report URLs.
            </p>
          </div>
        </header>

        <ResultsView
          initialLines={report.lines}
          initialAudit={report.result}
          slug={report.slug}
          isPublicShare={true}
        />

        <section
          aria-label="Run your own audit"
          className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-zinc-200 bg-white p-5"
        >
          <div>
            <h2 className="text-sm font-semibold text-zinc-950">
              Want to see what your own LLM stack is wasting?
            </h2>
            <p className="mt-0.5 text-xs text-zinc-600">
              Free 30-second audit across 6 providers. No login required.
            </p>
          </div>
          <Link
            href="/"
            className="btn-press inline-flex min-h-[40px] items-center rounded-md bg-zinc-950 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2"
          >
            Audit Your Own Stack →
          </Link>
        </section>
      </main>
    </div>
  );
}
