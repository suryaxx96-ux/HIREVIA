const crypto = require("node:crypto");
const nodemailer = require("nodemailer");

const RESET_LIFETIME_MS = 20 * 60 * 1000;

function hashResetToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function createResetToken() {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, hash: hashResetToken(token) };
}

function recoveryConfig(env = process.env) {
  if (!env.SMTP_HOST || !env.MAIL_FROM || !env.APP_URL) return null;
  let appUrl;
  try {
    appUrl = new URL(env.APP_URL);
  } catch {
    return null;
  }
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(appUrl.hostname);
  if ((appUrl.protocol !== "https:" && !(local && appUrl.protocol === "http:")) ||
      appUrl.username || appUrl.password || appUrl.search || appUrl.hash) return null;
  const port = Number(env.SMTP_PORT || 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535 ||
      Boolean(env.SMTP_USER) !== Boolean(env.SMTP_PASS)) return null;
  return { appUrl: appUrl.href, host: env.SMTP_HOST, port,
    secure: env.SMTP_SECURE === "true" || port === 465,
    from: env.MAIL_FROM, user: env.SMTP_USER, pass: env.SMTP_PASS };
}

async function sendResetEmail(config, email, token) {
  const link = new URL(config.appUrl);
  link.searchParams.set("reset", token);
  const transport = nodemailer.createTransport({
    host: config.host, port: config.port, secure: config.secure,
    requireTLS: !config.secure && !["localhost", "127.0.0.1", "::1"].includes(config.host),
    ...(config.user ? { auth: { user: config.user, pass: config.pass } } : {})
  });
  try {
    await transport.sendMail({
      from: config.from, to: email, subject: "Reset your HIREVIA password",
      text: "Use this link to reset your HIREVIA password within 20 minutes:\n\n" +
        link.href + "\n\nIf you did not request this, you can ignore this email."
    });
  } finally {
    transport.close();
  }
}

module.exports = { RESET_LIFETIME_MS, hashResetToken, createResetToken, recoveryConfig, sendResetEmail };
