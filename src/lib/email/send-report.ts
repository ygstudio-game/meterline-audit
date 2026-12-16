import nodemailer from "nodemailer";
import { Resend } from "resend";

async function deliverEmail({
  to,
  subject,
  text,
  html,
}: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<"sent" | "skipped" | "failed"> {

  // Option 1: Gmail OAuth2 + Nodemailer
  if (
    process.env.EMAIL_SENDER_ADDRESS &&
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GOOGLE_REFRESH_TOKEN
  ) {
    try {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          type: "OAuth2",
          user: process.env.EMAIL_SENDER_ADDRESS,
          clientId: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          refreshToken: process.env.GOOGLE_REFRESH_TOKEN,
        },
      });
      await transporter.sendMail({
        from:
          process.env.EMAIL_FROM ??
          `Meterline Audit <${process.env.EMAIL_SENDER_ADDRESS}>`,
        to,
        subject,
        text,
        html,
      });
      return "sent";
    } catch (err) {
      console.error("Gmail OAuth2 email failed:", err);
      return "failed";
    }
  }

  // Option 2: Nodemailer SMTP (App Password)
  if (process.env.SMTP_USER && process.env.SMTP_PASS) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST ?? "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT ?? 465),
        secure: true,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      await transporter.sendMail({
        from: process.env.EMAIL_FROM ?? process.env.SMTP_USER,
        to,
        subject,
        text,
        html,
      });
      return "sent";
    } catch (err) {
      console.error("SMTP email failed:", err);
      return "failed";
    }
  }

  // Option 3: Resend API
  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) {
    try {
      const resend = new Resend(process.env.RESEND_API_KEY);
      const { error } = await resend.emails.send({
        from: process.env.EMAIL_FROM,
        to,
        subject,
        text,
        html,
      });
      if (error) {
        console.error("Resend error:", error);
        return "failed";
      }
      return "sent";
    } catch (err) {
      console.error("Resend email failed:", err);
      return "failed";
    }
  }

  return "skipped";
}

export interface SendReportEmailParams {
  to: string;
  reportUrl: string;
  annualSavingsUsd: number;
  efficiencyGrade: string;
}

export async function sendReportEmail({
  to,
  reportUrl,
  annualSavingsUsd,
  efficiencyGrade,
}: SendReportEmailParams): Promise<"sent" | "skipped" | "failed"> {
  const savingsStr = `$${Math.round(annualSavingsUsd).toLocaleString("en-US")}`;
  const subject = `Your Meterline Audit Report: ${savingsStr}/yr potential savings (Grade ${efficiencyGrade})`;
  const text = [
    `Here is your Meterline Audit report:`,
    ``,
    `Estimated Annual Savings: ${savingsStr}/yr`,
    `API Efficiency Grade: ${efficiencyGrade}`,
    `View & share your report: ${reportUrl}`,
    ``,
    `— Meterline Audit`,
  ].join("\n");

  const html = `
    <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;color:#0f172a">
      <h2 style="margin-bottom:8px">Meterline Audit Report</h2>
      <p style="color:#475569;font-size:14px">
        Your deterministic 5-stage LLM cost audit is ready.
      </p>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:16px;margin:16px 0">
        <div style="font-size:12px;color:#64748b;text-transform:uppercase">Estimated Annual Savings</div>
        <div style="font-size:28px;font-weight:700;color:#047857">${savingsStr}/yr</div>
        <div style="font-size:13px;color:#334155;margin-top:4px">API Efficiency Grade: <strong>${efficiencyGrade}</strong></div>
      </div>
      <a href="${reportUrl}" style="display:inline-block;background:#047857;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:600;font-size:14px">
        Open Shareable Report →
      </a>
    </div>
  `;

  return deliverEmail({ to, subject, text, html });
}

export interface SendPriceAlertParams {
  to: string;
  reportUrl: string;
  previousOptimizedMonthlyUsd: number;
  newOptimizedMonthlyUsd: number;
  newAnnualSavingsUsd: number;
}

export async function sendPriceAlertEmail({
  to,
  reportUrl,
  previousOptimizedMonthlyUsd,
  newOptimizedMonthlyUsd,
  newAnnualSavingsUsd,
}: SendPriceAlertParams): Promise<"sent" | "skipped" | "failed"> {
  const prevStr = `$${Math.round(previousOptimizedMonthlyUsd).toLocaleString("en-US")}`;
  const nextStr = `$${Math.round(newOptimizedMonthlyUsd).toLocaleString("en-US")}`;
  const annualStr = `$${Math.round(newAnnualSavingsUsd).toLocaleString("en-US")}`;
  const subject = `Meterline Price Alert: Optimized spend moved from ${prevStr}/mo to ${nextStr}/mo`;
  const text = [
    `Provider rates changed for one or more models in your saved Meterline Audit:`,
    ``,
    `Previous Optimized Spend: ${prevStr}/mo`,
    `Updated Optimized Spend: ${nextStr}/mo`,
    `New Annual Savings: ${annualStr}/yr`,
    `Open updated report: ${reportUrl}`,
  ].join("\n");

  const html = `
    <div style="font-family:system-ui,sans-serif;max-width:520px;margin:0 auto;color:#09090b">
      <h2 style="margin-bottom:8px">Provider Price-Change Alert</h2>
      <p style="color:#52525b;font-size:14px">
        We re-ran your saved Meterline Audit against updated provider pricing.
      </p>
      <div style="background:#fafafa;border:1px solid #e4e4e7;border-radius:8px;padding:16px;margin:16px 0">
        <div style="font-size:13px;color:#52525b">Optimized Monthly Spend: <strong>${prevStr}/mo → ${nextStr}/mo</strong></div>
        <div style="font-size:22px;font-weight:700;color:#047857;margin-top:6px">New Annual Savings: ${annualStr}/yr</div>
      </div>
      <a href="${reportUrl}" style="display:inline-block;background:#047857;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:600;font-size:14px">
        View Updated Report →
      </a>
    </div>
  `;

  return deliverEmail({ to, subject, text, html });
}
