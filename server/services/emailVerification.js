const crypto = require("node:crypto");
const { recoveryConfig } = require("./passwordRecovery");
const { sendTransactionalEmail } = require("./transactionalEmail");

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

  await sendTransactionalEmail(config, {
    to: email,
    subject: "Verify your HIREVIA email",
    text:
      "Verify your email address within 24 hours to finish creating your HIREVIA account:\n\n" +
      link.href +
      "\n\nIf you did not create this account, you can ignore this email."
  });
}

module.exports = {
  VERIFICATION_LIFETIME_MS,
  hashVerificationToken,
  createVerificationToken,
  sendVerificationEmail,
  verificationConfig: recoveryConfig
};
