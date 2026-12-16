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
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            {lineResult.line.label}
          </h3>
          <p className="mt-0.5 text-xs text-slate-600">
            {lineResult.currentModel.name} ({fmtUsd(lineResult.baselineMonthlyUsd)}/mo)
            {" → "}
            <span className="font-semibold text-teal-800">
              {lineResult.recommendedModel.name}
            </span>
            {lineResult.routedEasyModel
              ? ` + 50% ${lineResult.routedEasyModel.name}`
              : ""}
            {" → "}
            <span className="font-mono font-semibold text-slate-900">
              {fmtUsd(lineResult.finalMonthlyUsd)}/mo
            </span>
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-mono text-xs font-semibold text-emerald-800">
          Save {fmtUsd(lineResult.totalSavingsMonthlyUsd)}/mo
        </span>
      </div>

      <p className="mt-2.5 text-xs text-slate-600">{lineResult.reason}</p>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-200 text-slate-600">
              <th scope="col" className="py-2 pr-3 font-medium">Top 3 Eligible Models</th>
              <th scope="col" className="py-2 pr-3 font-medium">Tier</th>
              <th scope="col" className="py-2 pr-3 font-medium">Base Cost / Mo</th>
              <th scope="col" className="py-2 font-medium">Trade-off</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {lineResult.topThreeModels.map((alt) => (
              <tr key={alt.model.id}>
                <td className="py-2 pr-3 font-medium text-slate-900">
                  {alt.model.name}
                </td>
                <td className="py-2 pr-3 uppercase text-slate-600">
                  {alt.model.tier}
                </td>
                <td className="py-2 pr-3 font-mono text-slate-900">
                  {fmtUsd(alt.estimatedMonthlyUsd)}
                </td>
                <td className="py-2 text-slate-600">{alt.tradeoff}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

