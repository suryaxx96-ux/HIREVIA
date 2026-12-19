const { OAuth2Client } = require("google-auth-library");

function googleClientId() {
  const id = process.env.GOOGLE_CLIENT_ID?.trim();
  return id && /^[\w-]+\.apps\.googleusercontent\.com$/.test(id) ? id : null;
}

function allowedGoogleOrigin(origin) {
  if (!origin) return false;
  const allowed = new Set();
  for (const value of (process.env.GOOGLE_ALLOWED_ORIGINS || "").split(",")) {
    try {
      const url = new URL(value.trim());
      if (url.origin === value.trim() && (url.protocol === "https:" ||
          (url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname)))) allowed.add(url.origin);
    } catch { /* Ignore invalid entries. */ }
  }
  if (process.env.NODE_ENV !== "production") {
    allowed.add("http://localhost:5173");
    allowed.add("http://127.0.0.1:5173");
  }
  return allowed.has(origin);
}

async function verifyGoogleCredential(credential) {
  const audience = googleClientId();
  if (!audience || typeof credential !== "string" || credential.length > 10000) return null;
  try {
    const ticket = await new OAuth2Client().verifyIdToken({ idToken: credential, audience });
    const payload = ticket.getPayload();
    if (!payload || payload.email_verified !== true || typeof payload.sub !== "string" ||
        typeof payload.email !== "string" || payload.email.length > 254) return null;
    return { subject: payload.sub, email: payload.email.trim().toLowerCase(),
      name: typeof payload.name === "string" ? payload.name.trim().slice(0, 80) : "" };
  } catch {
    return null;
  }
}

module.exports = { googleClientId, allowedGoogleOrigin, verifyGoogleCredential };
