const crypto = require("node:crypto");

const RESET_LIFETIME_MS = 20 * 60 * 1000;

function hashResetToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function createResetToken() {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, hash: hashResetToken(token) };
}

function recoveryConfig(env = process.env) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM || !env.APP_URL) return null;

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

  return {
    appUrl: appUrl.href,
    from: env.MAIL_FROM,
    apiKey: env.RESEND_API_KEY
  };
}

async function sendResetEmail(config, email, token) {
  const link = new URL(config.appUrl);
  link.searchParams.set("reset", token);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: config.from,
      to: [email],
      subject: "Reset your HIREVIA password",
      text:
        "Use this link to reset your HIREVIA password within 20 minutes:\n\n" +
        link.href +
        "\n\nIf you did not request this, you can ignore this email."
    })
  });

  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.message || "Could not send the password reset email.");
  }
}

module.exports = {
  RESET_LIFETIME_MS,
  hashResetToken,
  createResetToken,
  recoveryConfig,
  sendResetEmail
};