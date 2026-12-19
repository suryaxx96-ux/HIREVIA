const crypto = require("node:crypto");
const { recoveryConfig } = require("./passwordRecovery");

const VERIFICATION_LIFETIME_MS = 24 * 60 * 60 * 1000;

function hashVerificationToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function createVerificationToken() {
  const token = crypto.randomBytes(32).toString("hex");
  return { token, hash: hashVerificationToken(token) };
}

async function sendVerificationEmail(config, email, token) {
  const link = new URL(config.appUrl);
  link.searchParams.set("verify", token);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: config.from,
      to: [email],
      subject: "Verify your HIREVIA email",
      text:
        "Verify your email address within 24 hours to finish creating your HIREVIA account:\n\n" +
        link.href +
        "\n\nIf you did not create this account, you can ignore this email."
    })
  });

  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.message || "Could not send the verification email.");
  }
}

module.exports = {
  VERIFICATION_LIFETIME_MS,
  hashVerificationToken,
  createVerificationToken,
  sendVerificationEmail,
  verificationConfig: recoveryConfig
};