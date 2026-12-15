import {
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { AuditResult, WorkloadLine } from "@/lib/cost-engine/types";

export const reports = pgTable(
  "reports",
  {
    id: serial("id").primaryKey(),
    slug: text("slug").notNull(),
    /** Sanitized workload lines only — NEVER store email, company, or IP here */
    inputJson: jsonb("input_json").$type<WorkloadLine[]>().notNull(),
    resultJson: jsonb("result_json").$type<AuditResult>().notNull(),
    totalBaselineUsd: numeric("total_baseline_usd", {
      precision: 12,
      scale: 2,
    }).notNull(),
    totalOptimizedUsd: numeric("total_optimized_usd", {
      precision: 12,
      scale: 2,
    }).notNull(),
    efficiencyGrade: text("efficiency_grade").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [uniqueIndex("reports_slug_idx").on(t.slug)],
);

export const leads = pgTable(
  "leads",
  {
    id: serial("id").primaryKey(),
    reportId: integer("report_id")
      .references(() => reports.id, { onDelete: "cascade" })
      .notNull(),
    email: text("email").notNull(),
    company: text("company"),
    role: text("role"),
    monthlySpendBand: text("monthly_spend_band"),
    leadType: text("lead_type")
      .$type<"report_save" | "price_alert">()
      .default("report_save")
      .notNull(),
    emailStatus: text("email_status")
      .$type<"sent" | "skipped" | "failed">()
      .default("skipped")
      .notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (t) => [index("leads_report_id_idx").on(t.reportId)],
);

export const rateLimits = pgTable("rate_limits", {
  key: text("key").primaryKey(),
  count: integer("count").notNull().default(1),
  resetAt: timestamp("reset_at", { withTimezone: true }).notNull(),
});

export const llmUsageDaily = pgTable("llm_usage_daily", {
  dateUtc: text("date_utc").primaryKey(),
  totalRequests: integer("total_requests").notNull().default(0),
  totalInputTokens: integer("total_input_tokens").notNull().default(0),
  totalOutputTokens: integer("total_output_tokens").notNull().default(0),
  estimatedSpendUsd: numeric("estimated_spend_usd", {
    precision: 10,
    scale: 6,
  })
    .notNull()
    .default("0"),
});
