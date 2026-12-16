"use client";

import { useState } from "react";
import { Mail, ArrowRight, Bell } from "lucide-react";

interface LeadCaptureCardProps {
  slug: string | null;
  monthlySavingsUsd: number;
  onEnsureSaved?: () => Promise<string | null>;
}

export function LeadCaptureCard({
  slug,
  monthlySavingsUsd,
  onEnsureSaved,
}: LeadCaptureCardProps) {
  const isHighSavings = monthlySavingsUsd >= 1000;
  const isLowSavings = monthlySavingsUsd < 50;

  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [spendBand, setSpendBand] = useState("$1k–$10k/mo");
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim() || submitting) return;
    setSubmitting(true);
    setStatusMsg(null);

    try {
      let targetSlug = slug;
      if (!targetSlug && onEnsureSaved) {
        targetSlug = await onEnsureSaved();
      }
      if (!targetSlug) {
        setStatusMsg(
          "Preview saved locally. Connect Neon DATABASE_URL to generate shareable report links.",
        );
        return;
      }

      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: targetSlug,
          email: email.trim(),
          company: company.trim() || undefined,
          role: role.trim() || undefined,
          monthlySpendBand: spendBand,
          leadType: isLowSavings ? "price_alert" : "report_save",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(data.error ?? "Could not save report.");
        return;
      }
      setStatusMsg(
        data.emailSent
          ? "Saved! Check your inbox for your report link."
          : "Report saved! Copy your shareable link above.",
      );
    } catch {
      setStatusMsg("Network error saving lead. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="lead-cta-heading"
      className={`rounded-lg border p-5 ${
        isHighSavings
          ? "border-emerald-300 bg-emerald-50/70"
          : "border-zinc-200 bg-white"
      }`}
    >
      {isHighSavings ? (
        <div>
          <span className="inline-block rounded-md bg-emerald-800 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
            High-Savings Opportunity
          </span>
          <h3
            id="lead-cta-heading"
            className="tabular-nums mt-2 text-lg font-bold text-zinc-900"
          >
            Lock in ${Math.round(monthlySavingsUsd).toLocaleString("en-US")}/mo
            in savings with Meterline
          </h3>
          <p className="mt-1 text-xs text-emerald-950">
            Your workload qualifies for Meterline committed-use capacity (20%
            off list) plus automated session-seam routing. Save this audit and
            book a 15-min architecture review.
          </p>
        </div>
      ) : isLowSavings ? (
        <div>
          <div className="flex items-center gap-2 text-zinc-900">
            <Bell className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            <h3 id="lead-cta-heading" className="text-base font-bold">
              Your stack is already lean
            </h3>
          </div>
          <p className="mt-1 text-xs text-zinc-700">
            Estimated savings are under $50/mo—we won&apos;t invent fake
            savings. Leave your email and we&apos;ll notify you when provider
            prices drop for your stack.
          </p>
        </div>
      ) : (
        <div>
          <h3
            id="lead-cta-heading"
            className="text-base font-bold text-zinc-900"
          >
            Email this audit report to yourself or your team
          </h3>
          <p className="mt-1 text-xs text-zinc-700">
            Get a permanent link to this breakdown plus the implementation
            snippet.
          </p>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
      >
        <div>
          <label
            htmlFor="lead-email"
            className="block text-xs font-medium text-zinc-800"
          >
            Work Email *
          </label>
          <input
            id="lead-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
            className="mt-1 min-h-[40px] w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
          />
        </div>

        <div>
          <label
            htmlFor="lead-company"
            className="block text-xs font-medium text-zinc-800"
          >
            Company (optional, stripped from public URL)
          </label>
          <input
            id="lead-company"
            type="text"
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="Acme AI"
            className="mt-1 min-h-[40px] w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
          />
        </div>

        <div>
          <label
            htmlFor="lead-role"
            className="block text-xs font-medium text-zinc-800"
          >
            Role (optional)
          </label>
          <input
            id="lead-role"
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="Staff Engineer / CTO"
            className="mt-1 min-h-[40px] w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-500 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
          />
        </div>

        <div>
          <label
            htmlFor="lead-spend"
            className="block text-xs font-medium text-zinc-800"
          >
            Monthly LLM Spend Band
          </label>
          <select
            id="lead-spend"
            value={spendBand}
            onChange={(e) => setSpendBand(e.target.value)}
            className="mt-1 min-h-[40px] w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-700/20"
          >
            <option value="<$500/mo">&lt;$500/mo</option>
            <option value="$500–$1k/mo">$500–$1k/mo</option>
            <option value="$1k–$10k/mo">$1k–$10k/mo</option>
            <option value="$10k+/mo">$10k+/mo</option>
          </select>
        </div>

        <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs text-zinc-700">
            No spam. Your email and company are never shown on public links.
          </span>
          <button
            type="submit"
            disabled={submitting}
            className="btn-press inline-flex min-h-[40px] items-center gap-2 rounded-md bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-900 focus:ring-offset-2 disabled:opacity-60"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            {submitting
              ? "Saving..."
              : isLowSavings
                ? "Notify Me on Price Drops"
                : isHighSavings
                  ? "Email Report & Request Meterline Call"
                  : "Email Report Link"}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </form>

      {statusMsg ? (
        <p
          role="status"
          aria-live="polite"
          className="mt-3 text-xs font-semibold text-emerald-900"
        >
          {statusMsg}
        </p>
      ) : null}
    </section>
  );
}
