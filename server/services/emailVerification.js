const crypto = require("node:crypto");
const nodemailer = require("nodemailer");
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
  const transport = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    requireTLS: !config.secure && !["localhost", "127.0.0.1", "::1"].includes(config.host),
    ...(config.user ? { auth: { user: config.user, pass: config.pass } } : {})
  });
  try {
    await transport.sendMail({
      from: config.from,
      to: email,
      subject: "Verify your HIREVIA email",
      text: "Verify your email address within 24 hours to finish creating your HIREVIA account:\n\n" +
        link.href + "\n\nIf you did not create this account, you can ignore this email."
    });
  } finally {
    transport.close();
  }
}

module.exports = {
  VERIFICATION_LIFETIME_MS,
  hashVerificationToken,
  createVerificationToken,
  sendVerificationEmail,
  verificationConfig: recoveryConfig
};
