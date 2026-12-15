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
      delta: 0,
      color: "fill-slate-800",
      isTotal: true,
    },
    {
      label: "1. Model Downgrade",
      amount: levers.downgradeUsd,
      delta: -levers.downgradeUsd,
      color: "fill-teal-700",
      isTotal: false,
    },
    {
      label: "2. Smart Routing",
      amount: levers.routingUsd,
      delta: -levers.routingUsd,
      color: "fill-teal-600",
      isTotal: false,
    },
    {
      label: "3. Prompt Caching",
      amount: levers.cachingUsd,
      delta: -levers.cachingUsd,
      color: "fill-emerald-600",
      isTotal: false,
    },
    {
      label: "4. Batch / Off-Peak",
      amount: levers.batchUsd,
      delta: -levers.batchUsd,
      color: "fill-emerald-500",
      isTotal: false,
    },
    {
      label: "5. Meterline (-20%)",
      amount: levers.meterlineUsd,
      delta: -levers.meterlineUsd,
      color: "fill-cyan-600",
      isTotal: false,
    },
    {
      label: "Optimized Spend",
      amount: finalMonthlyUsd,
      delta: 0,
      color: "fill-slate-900",
      isTotal: true,
    },
  ];

  const barHeight = 24;
  const rowGap = 36;
  const labelWidth = 148;
  const chartWidth = 340;
  const totalHeight = steps.length * rowGap + 12;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">
          LLM Waste Waterfall (Sequential, Zero Double-Counting)
        </h3>
        <span className="font-mono text-xs text-slate-500">
          $/month
        </span>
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
            (step.amount / maxVal) * chartWidth,
          );
          return (
            <g key={step.label} transform={`translate(0, ${y})`}>
              <text
                x={0}
                y={16}
                className="fill-slate-700 text-[12px] font-medium"
              >
                {step.label}
              </text>
              <rect
                x={labelWidth}
                y={0}
                width={width}
                height={barHeight}
                rx={4}
                className={step.color}
              />
              <text
                x={labelWidth + width + 8}
                y={16}
                className="fill-slate-900 font-mono text-[12px] font-semibold"
              >
                {step.isTotal
                  ? fmtUsd(step.amount)
                  : step.amount > 0.01
                    ? `-${fmtUsd(step.amount)}`
                    : "$0.00"}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

