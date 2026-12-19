const crypto = require("node:crypto");
const { sendTransactionalEmail } = require("./transactionalEmail");

const RESET_LIFETIME_MS = 20 * 60 * 1000;

function hashResetToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function createResetToken() {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, hash: hashResetToken(token) };
}

function recoveryConfig(env = process.env) {
  if (!env.MAIL_FROM || !env.APP_URL) return null;

  let appUrl;
  try {
    appUrl = new URL(env.APP_URL);
  } catch {
    return null;
  }

  const local = ["localhost", "127.0.0.1", "[::1]"].includes(appUrl.hostname);
  if (
    (appUrl.protocol !== "https:" && !(local && appUrl.protocol === "http:")) ||
    appUrl.username ||
    appUrl.password ||
    appUrl.search ||
    appUrl.hash
  ) {
    return null;
  }

  const provider = String(env.MAIL_PROVIDER || (env.RESEND_API_KEY ? "resend" : "smtp")).toLowerCase();
  if (!["resend", "brevo", "smtp"].includes(provider)) return null;

  const config = {
    appUrl: appUrl.href,
    from: env.MAIL_FROM,
    provider
  };

  if (provider === "resend") {
    if (!env.RESEND_API_KEY) return null;
    config.apiKey = env.RESEND_API_KEY;
    return config;
  }

  if (provider === "brevo") {
    if (!env.BREVO_API_KEY) return null;
    const match = /^\s*(.*?)\s*<([^<>]+)>\s*$/.exec(env.MAIL_FROM);
    const email = (match ? match[2] : env.MAIL_FROM).trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
    config.apiKey = env.BREVO_API_KEY;
    config.sender = { name: match?.[1]?.trim() || "HIREVIA", email };
    return config;
  }

  const port = Number(env.SMTP_PORT || 587);
  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS ||
      !Number.isInteger(port) || port < 1 || port > 65535) return null;

  config.host = env.SMTP_HOST;
  config.port = port;
  config.secure = env.SMTP_SECURE === "true" || port === 465;
  config.user = env.SMTP_USER;
  config.pass = env.SMTP_PASS;
  return config;
}

async function sendResetEmail(config, email, token) {
  const link = new URL(config.appUrl);
  link.searchParams.set("reset", token);

  await sendTransactionalEmail(config, {
    to: email,
    subject: "Reset your HIREVIA password",
    text:
      "Use this link to reset your HIREVIA password within 20 minutes:\n\n" +
      link.href +
      "\n\nIf you did not request this, you can ignore this email."
  });
}

module.exports = {
  RESET_LIFETIME_MS,
  hashResetToken,
  createResetToken,
  recoveryConfig,
  sendResetEmail
};
