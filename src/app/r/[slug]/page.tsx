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
      title: "Report Not Found — Meterline Audit",
    };
  }

  const annualSavings = Math.round(report.result.annualSavingsUsd).toLocaleString(
    "en-US",
  );
  const title = `Meterline Audit: $${annualSavings}/yr Potential LLM Savings (Grade ${report.result.efficiencyGrade})`;
  const description = `${Math.round(report.result.savingsPct * 100)}% reduction across ${report.lines.length} workload line(s) via deterministic model routing, prompt caching, batching, and Meterline capacity.`;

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

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-medium text-slate-600">
            Public Audit Receipt · #{report.slug}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            LLM Cost Optimization Audit
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            All personal details (email &amp; company) are stripped from public report URLs.
          </p>
        </div>

        <Link
          href="/"
          className="btn-press inline-flex min-h-[40px] items-center rounded-md bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 focus:outline-none focus:ring-2 focus:ring-teal-700 focus:ring-offset-2"
        >
          Audit Your Own Stack →
        </Link>
      </header>

      <ResultsView
        initialLines={report.lines}
        initialAudit={report.result}
        slug={report.slug}
        isPublicShare={true}
      />
    </main>
  );
}

