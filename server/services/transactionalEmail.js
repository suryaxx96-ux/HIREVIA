const nodemailer = require("nodemailer");

async function sendTransactionalEmail(config, { to, subject, text }) {
  if (config.provider === "smtp") {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      requireTLS: !config.secure,
      auth: { user: config.user, pass: config.pass }
    });

    try {
      await transporter.sendMail({ from: config.from, to, subject, text });
    } finally {
      transporter.close();
    }
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ from: config.from, to: [to], subject, text })
  });

  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.message || "Could not send the email.");
  }
}

module.exports = { sendTransactionalEmail };
