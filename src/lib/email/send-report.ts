import nodemailer from "nodemailer";
import { Resend } from "resend";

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
        <div style="font-size:28px;font-weight:700;color:#0f766e">${savingsStr}/yr</div>
        <div style="font-size:13px;color:#334155;margin-top:4px">API Efficiency Grade: <strong>${efficiencyGrade}</strong></div>
      </div>
      <a href="${reportUrl}" style="display:inline-block;background:#0f766e;color:#fff;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:600;font-size:14px">
        Open Shareable Report →
      </a>
    </div>
  `;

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
