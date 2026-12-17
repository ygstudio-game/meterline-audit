import { ImageResponse } from "next/og";
import { getPublicReportBySlug } from "@/lib/reports/public-report";
import { getSiteUrl } from "@/lib/site-url";

export const alt = "Meterline Audit: LLM Cost Optimization Receipt";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function fmtUsd(val: number): string {
  return `$${Math.round(val).toLocaleString("en-US")}`;
}

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  let annualSavings = "$0";
  let currentMonthly = "$0";
  let optimizedMonthly = "$0";
  let grade = "A";
  let pct = "0.0";

  try {
    const { slug } = await params;
    const report = await getPublicReportBySlug(slug);
    if (report) {
      annualSavings = fmtUsd(report.result.annualSavingsUsd);
      currentMonthly = fmtUsd(report.result.totalBaselineMonthlyUsd);
      optimizedMonthly = fmtUsd(report.result.totalFinalMonthlyUsd);
      grade = report.result.efficiencyGrade;
      pct = (report.result.savingsPct * 100).toFixed(1);
    }
  } catch {
    // Fallback card rendered cleanly below
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0f172a",
          color: "#f8fafc",
          padding: "56px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              style={{
                fontSize: "20px",
                color: "#2dd4bf",
                letterSpacing: "2px",
                textTransform: "uppercase",
              }}
            >
              METERLINE AUDIT · COST RECEIPT
            </span>
            <span
              style={{
                fontSize: "34px",
                fontWeight: 700,
                marginTop: "8px",
              }}
            >
              Deterministic LLM Spend Breakdown
            </span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              width: "110px",
              height: "110px",
              borderRadius: "16px",
              border: "2px solid #2dd4bf",
              backgroundColor: "#134e4a",
            }}
          >
            <span style={{ fontSize: "16px", color: "#99f6e4" }}>GRADE</span>
            <span style={{ fontSize: "52px", fontWeight: 800 }}>{grade}</span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            backgroundColor: "#1e293b",
            borderRadius: "20px",
            padding: "36px",
            border: "1px solid #334155",
          }}
        >
          <span style={{ fontSize: "22px", color: "#94a3b8" }}>
            Estimated Annual Savings ({pct}% reduction)
          </span>
          <span
            style={{
              fontSize: "76px",
              fontWeight: 800,
              color: "#34d399",
              marginTop: "6px",
            }}
          >
            {annualSavings}/yr
          </span>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "32px",
              marginTop: "20px",
              fontSize: "24px",
              color: "#cbd5e1",
            }}
          >
            <span>Current: {currentMonthly}/mo</span>
            <span>→</span>
            <span style={{ color: "#2dd4bf", fontWeight: 700 }}>
              Optimized: {optimizedMonthly}/mo
            </span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "20px",
            color: "#94a3b8",
          }}
        >
          <span>Downgrade · Routing · Caching · Batch · Meterline 20%</span>
          <span>{new URL(getSiteUrl()).host}</span>
        </div>
      </div>
    ),
    { ...size },
  );
}

