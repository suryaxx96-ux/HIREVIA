const nodemailer = require("nodemailer");

async function sendTransactionalEmail(config, { to, subject, text }) {
  if (config.provider === "smtp") {
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      requireTLS: !config.secure,
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      auth: { user: config.user, pass: config.pass }
    });

    try {
      await transporter.sendMail({ from: config.from, to, subject, text });
    } finally {
      transporter.close();
    }
    return;
  }

  if (config.provider === "brevo") {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": config.apiKey,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        sender: config.sender,
        to: [{ email: to }],
        subject,
        textContent: text
      }),
      signal: AbortSignal.timeout(15000)
    });

    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(result.message || "Could not send the email through Brevo.");
    }
    return;
  }

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ from: config.from, to: [to], subject, text }),
    signal: AbortSignal.timeout(15000)
  });

  if (!response.ok) {
    const result = await response.json().catch(() => ({}));
    throw new Error(result.message || "Could not send the email.");
  }
}

module.exports = { sendTransactionalEmail };
