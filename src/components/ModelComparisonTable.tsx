import type { LineAuditResult } from "@/lib/cost-engine/types";

function fmtUsd(val: number): string {
  return val >= 100
    ? `$${Math.round(val).toLocaleString("en-US")}`
    : `$${val.toFixed(2)}`;
}

export function ModelComparisonTable({
  lineResult,
}: {
  lineResult: LineAuditResult;
}) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-zinc-200 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">
            {lineResult.line.label}
          </h3>
          <p className="mt-0.5 text-xs leading-snug text-zinc-700">
            {lineResult.currentModel.name} (
            <span className="tabular-nums font-mono">
              {fmtUsd(lineResult.baselineMonthlyUsd)}/mo
            </span>
            )
            {" → "}
            <span className="font-semibold text-emerald-800">
              {lineResult.recommendedModel.name}
            </span>
            {lineResult.routedEasyModel
              ? ` + 50% ${lineResult.routedEasyModel.name}`
              : ""}
            {" → "}
            <span className="tabular-nums font-mono font-semibold text-zinc-900">
              {fmtUsd(lineResult.finalMonthlyUsd)}/mo
            </span>
          </p>
        </div>
        <span className="tabular-nums rounded-md bg-emerald-50 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-900">
          Save {fmtUsd(lineResult.totalSavingsMonthlyUsd)}/mo
        </span>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-zinc-600">
        {lineResult.reason}
      </p>

      {/* Mobile compact list (390px friendly, zero cramped table wrapping) */}
      <div className="mt-4 divide-y divide-zinc-200 sm:hidden">
        {lineResult.topThreeModels.map((alt) => (
          <div key={alt.model.id} className="py-2.5 first:pt-0 last:pb-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-zinc-900">
                  {alt.model.name}
                </span>
                <span className="rounded-md bg-zinc-100 px-1.5 py-0.5 text-xs font-semibold uppercase text-zinc-700">
                  {alt.model.tier}
                </span>
              </div>
              <span className="tabular-nums font-mono text-xs font-semibold text-zinc-900">
                {fmtUsd(alt.estimatedMonthlyUsd)}/mo
              </span>
            </div>
            <p className="mt-1 text-xs text-zinc-600">{alt.tradeoff}</p>
          </div>
        ))}
      </div>

      {/* Desktop / Tablet comparison table */}
      <div className="mt-4 hidden overflow-x-auto sm:block">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-200 text-zinc-700">
              <th scope="col" className="py-2.5 pr-3 font-medium">
                Top 3 Eligible Models
              </th>
              <th scope="col" className="py-2.5 pr-3 font-medium">
                Tier
              </th>
              <th scope="col" className="py-2.5 pr-3 font-medium">
                Base Cost / Mo
              </th>
              <th scope="col" className="py-2.5 font-medium">
                Trade-off
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {lineResult.topThreeModels.map((alt) => (
              <tr key={alt.model.id} className="row-hover hover:bg-zinc-50/80">
                <td className="py-2.5 pr-3 font-medium text-zinc-900">
                  {alt.model.name}
                </td>
                <td className="py-2.5 pr-3 uppercase text-zinc-600">
                  {alt.model.tier}
                </td>
                <td className="tabular-nums py-2.5 pr-3 font-mono text-zinc-900">
                  {fmtUsd(alt.estimatedMonthlyUsd)}
                </td>
                <td className="py-2.5 text-zinc-600">{alt.tradeoff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
