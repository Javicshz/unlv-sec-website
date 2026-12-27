// mail.ts: sends email and optional Discord alerts.
// Uses plain fetch(), so it runs the same on Cloudflare Workers,
// AWS Lambda and Node.
//
// Providers (set MAIL_PROVIDER):
//   console  prints the email to the log (local development only; must be
//            set on purpose, an unset provider fails so nothing is lost silently)
//   resend   sends through Resend (https://resend.com), needs RESEND_API_KEY
// Note: one real provider. To add Amazon SES or another service,
// add a branch in sendMail with the same inputs.

import type { Config } from "./config.ts";

export type Mail = { to: string[]; subject: string; text: string; replyTo?: string; attachments?: { filename: string; content: string }[] }; // content: base64

// Strip new lines from anything that goes into an email header, so a
// visitor can never add extra headers (header injection).
export const headerSafe = (s: string) => s.replace(/[\r\n]+/g, " ").slice(0, 200);

export async function sendMail(cfg: Config, mail: Mail): Promise<void> {
  const msg = { ...mail, subject: headerSafe(mail.subject), replyTo: mail.replyTo && headerSafe(mail.replyTo) };
  if (cfg.mailProvider === "console") {
    console.log("[mail:console]", JSON.stringify({ to: msg.to, subject: msg.subject, replyTo: msg.replyTo, chars: msg.text.length, attachments: msg.attachments?.length || 0 }));
    return;
  }
  if (cfg.mailProvider === "resend") {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.resendApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: cfg.mailFrom, to: msg.to, subject: msg.subject, text: msg.text, reply_to: msg.replyTo, attachments: msg.attachments }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`resend ${res.status}`);
    return;
  }
  throw new Error("unknown mail provider");
}

// Short alert in a private board Discord channel. No message body is
// posted, only who wrote and about what. Mentions are disabled so a
// visitor cannot ping @everyone.
export async function notifyDiscord(cfg: Config, content: string): Promise<void> {
  if (!cfg.discordWebhookUrl) return;
  await fetch(cfg.discordWebhookUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content: content.slice(0, 1800), allowed_mentions: { parse: [] } }),
    signal: AbortSignal.timeout(3000),
  }).catch(() => {}); // an alert failing must not fail the form
}
