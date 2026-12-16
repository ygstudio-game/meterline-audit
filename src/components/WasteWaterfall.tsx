import type { LeverBreakdown } from "@/lib/cost-engine/types";

interface WasteWaterfallProps {
  baselineMonthlyUsd: number;
  finalMonthlyUsd: number;
  levers: LeverBreakdown;
}

function fmtUsd(val: number): string {
  if (val >= 1000) return `$${Math.round(val).toLocaleString("en-US")}`;
  return `$${val.toFixed(2)}`;
}

export function WasteWaterfall({
  baselineMonthlyUsd,
  finalMonthlyUsd,
  levers,
}: WasteWaterfallProps) {
  const maxVal = Math.max(baselineMonthlyUsd, 1);

  const steps = [
    {
      label: "Current Spend",
      amount: baselineMonthlyUsd,
      color: "fill-zinc-800",
      isTotal: true,
    },
    {
      label: "1. Model Downgrade",
      amount: levers.downgradeUsd,
      color: "fill-emerald-700",
      isTotal: false,
    },
    {
      label: "2. Smart Routing",
      amount: levers.routingUsd,
      color: "fill-emerald-600",
      isTotal: false,
    },
    {
      label: "3. Prompt Caching",
      amount: levers.cachingUsd,
      color: "fill-emerald-600",
      isTotal: false,
    },
    {
      label: "4. Batch / Off-Peak",
      amount: levers.batchUsd,
      color: "fill-emerald-500",
      isTotal: false,
    },
    {
      label: "5. Meterline (-20%)",
      amount: levers.meterlineUsd,
      color: "fill-emerald-800",
      isTotal: false,
    },
    {
      label: "Optimized Spend",
      amount: finalMonthlyUsd,
      color: "fill-zinc-900",
      isTotal: true,
    },
  ];

  const barHeight = 24;
  const rowGap = 36;
  const labelWidth = 152;
  const chartWidth = 330;
  const totalHeight = steps.length * rowGap + 12;

  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-5">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-zinc-950">
            Monthly Savings Breakdown
          </h3>
          <p className="text-xs leading-snug text-zinc-700">
            Applied sequentially so savings never double-count
          </p>
        </div>
        <span className="tabular-nums font-mono text-xs font-medium text-zinc-700">$/month</span>
      </div>

      <svg
        viewBox={`0 0 600 ${totalHeight}`}
        role="img"
        aria-label={`Monthly spend waterfall from ${fmtUsd(baselineMonthlyUsd)} down to ${fmtUsd(finalMonthlyUsd)}`}
        className="w-full overflow-visible"
      >
        {steps.map((step, i) => {
          const y = i * rowGap + 8;
          const width = Math.max(
            step.amount > 0 ? 4 : 0,
            Math.round((step.amount / maxVal) * chartWidth * 10) / 10,
          );
          const scale = step.amount > 0 ? Math.max(0.015, step.amount / maxVal) : 0;
          return (
            <g key={step.label} transform={`translate(0, ${y})`}>
              <text
                x={0}
                y={16}
                className="fill-zinc-700 text-[12px] font-medium"
              >
                {step.label}
              </text>
              <rect
                x={labelWidth}
                y={0}
                width={chartWidth}
                height={barHeight}
                rx={4}
                style={{
                  transformOrigin: `${labelWidth}px 0px`,
                  transform: `scaleX(${scale})`,
                }}
                className={`bar-smooth ${step.color}`}
              />
              <text
                x={labelWidth + width + 8}
                y={16}
                className={`tabular-nums font-mono text-[12px] font-semibold ${
                  !step.isTotal && step.amount <= 0.01
                    ? "fill-amber-800"
                    : "fill-zinc-900"
                }`}
              >
                {step.isTotal
                  ? fmtUsd(step.amount)
                  : step.amount > 0.01
                    ? `-${fmtUsd(step.amount)}`
                    : "$0.00 (unused)"}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
