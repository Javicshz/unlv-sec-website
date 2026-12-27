// config.ts: reads settings from environment variables.
// Cloudflare passes them per request; Node and Lambda use process.env.
// See .env.example for every setting.

export type Config = {
  allowedOrigins: string[];
  mailProvider: string;
  resendApiKey: string;
  mailFrom: string;
  to: Record<string, string[]>; // topic -> inboxes
  turnstileSecret: string;
  discordWebhookUrl: string;
};

const list = (v?: string) => (v || "").split(",").map((s) => s.trim()).filter(Boolean);

export function readConfig(env: Record<string, string | undefined>): Config {
  const fallback = list(env.MAIL_TO_DEFAULT);
  const pick = (v?: string) => (list(v).length ? list(v) : fallback);
  return {
    allowedOrigins: list(env.ALLOWED_ORIGINS),
    mailProvider: env.MAIL_PROVIDER || "", // no default: forgetting it fails loudly
    resendApiKey: env.RESEND_API_KEY || "",
    mailFrom: env.MAIL_FROM || "SEC Website <website@example.com>",
    to: {
      default: fallback,
      sponsor: pick(env.MAIL_TO_SPONSOR),
      rebelhacks: pick(env.MAIL_TO_REBELHACKS),
      rebelrepo: pick(env.MAIL_TO_REBELREPO),
      resources: pick(env.MAIL_TO_RESOURCES),
      newsletter: pick(env.MAIL_TO_NEWSLETTER),
      guestbook: pick(env.MAIL_TO_GUESTBOOK),
    },
    turnstileSecret: env.TURNSTILE_SECRET_KEY || "",
    discordWebhookUrl: env.DISCORD_WEBHOOK_URL || "",
  };
}

// Inboxes for a contact topic.
export const inboxFor = (cfg: Config, topic: string) => cfg.to[topic] || cfg.to.default;
