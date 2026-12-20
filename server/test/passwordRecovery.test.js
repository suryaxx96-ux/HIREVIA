const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createResetToken, hashResetToken, recoveryConfig, RESET_LIFETIME_MS } = require("../services/passwordRecovery");

test("reset tokens are random and stored as hashes", () => {
  const first = createResetToken();
  const second = createResetToken();
  assert.match(first.token, /^[a-f0-9]{64}$/);
  assert.notEqual(first.token, second.token);
  assert.notEqual(first.token, first.hash);
  assert.equal(hashResetToken(first.token), first.hash);
  assert.equal(RESET_LIFETIME_MS, 20 * 60 * 1000);
});

test("recovery configuration requires a trusted URL and complete SMTP settings", () => {
  const env = { SMTP_HOST: "smtp.example.com",
    MAIL_FROM: "support@example.com", APP_URL: "https://hirevia.example.com" };
  const completeEnv = { ...env, SMTP_USER: "mailer", SMTP_PASS: "test-password" };
  assert.equal(recoveryConfig({}), null);
  assert.equal(recoveryConfig({ ...env, APP_URL: "http://untrusted.example" }), null);
  assert.equal(recoveryConfig({ ...completeEnv, SMTP_USER: "" }), null);
  assert.equal(recoveryConfig({ ...completeEnv, SMTP_PORT: "invalid" }), null);
  assert.equal(recoveryConfig(completeEnv).port, 587);
  assert.ok(recoveryConfig({ ...completeEnv, APP_URL: "http://localhost:5173" }));
});

test("reset links are single-use and revoke existing sessions", async t => {
  const express = require("express");
  const bcrypt = require("bcryptjs");
  const jwt = require("jsonwebtoken");
  const nodemailer = require("nodemailer");
  const { once } = require("node:events");
  const User = require("../models/User");
  const keys = ["MAIL_PROVIDER", "SMTP_HOST", "SMTP_PORT", "SMTP_SECURE", "SMTP_USER", "SMTP_PASS", "MAIL_FROM", "APP_URL", "JWT_SECRET"];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  Object.assign(process.env, { MAIL_PROVIDER: "smtp", SMTP_HOST: "localhost", SMTP_PORT: "1025", SMTP_USER: "test-user", SMTP_PASS: "test-password", MAIL_FROM: "test@example.com",
    APP_URL: "http://localhost:5173", JWT_SECRET: "test-secret-that-is-at-least-32-characters" });
  delete process.env.SMTP_SECURE;
  t.after(() => {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });
  let storedHash, expiresAt, version = 0, passwordHash;
  let deliver;
  const delivered = new Promise(resolve => { deliver = resolve; });
  t.mock.method(nodemailer, "createTransport", () => ({
    async sendMail(message) { deliver(message); },
    close() {}
  }));
  t.mock.method(User, "findOneAndUpdate", (filter, update) => {
    if (update.$set.resetTokenHash) {
      storedHash = update.$set.resetTokenHash;
      expiresAt = update.$set.resetExpiresAt;
      return { select: async () => ({ email: filter.email }) };
    }
    if (filter.resetTokenHash !== storedHash) return Promise.resolve(null);
    passwordHash = update.$set.passwordHash;
    storedHash = undefined;
    version += 1;
    return Promise.resolve({ _id: "0123456789abcdef01234567" });
  });
  t.mock.method(User, "exists", async filter => Boolean(storedHash &&
    filter.resetTokenHash === storedHash && expiresAt > filter.resetExpiresAt.$gt));
  t.mock.method(User, "findById", () => ({ select: () => ({ lean: async () => ({ tokenVersion: version }) }) }));
  const app = express();
  app.use(express.json());
  app.use("/api/auth", require("../routes/recoveryRoutes"));
  app.get("/private", require("../middleware/authenticate"), (req, res) => res.sendStatus(200));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const base = "http://127.0.0.1:" + server.address().port;
  const post = (path, body) => fetch(base + path, { method: "POST",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const oldToken = jwt.sign({ v: 0 }, process.env.JWT_SECRET, { subject: "0123456789abcdef01234567" });
  assert.equal((await post("/api/auth/forgot-password", { email: "test@example.com" })).status, 200);
  const mail = await delivered;
  const token = new URL(mail.text.match(/https?:\/\/\S+/)[0]).searchParams.get("reset");
  assert.equal(storedHash, hashResetToken(token));
  const validExpiry = expiresAt;
  expiresAt = new Date(0);
  assert.equal((await post("/api/auth/reset-password", { token, password: "New-password-123!" })).status, 400);
  expiresAt = validExpiry;
  assert.equal((await post("/api/auth/reset-password", { token, password: "New-password-123!" })).status, 200);
  assert.ok(await bcrypt.compare("New-password-123!", passwordHash));
  assert.equal((await post("/api/auth/reset-password", { token, password: "New-password-123!" })).status, 400);
  assert.equal((await fetch(base + "/private", { headers: { Authorization: "Bearer " + oldToken } })).status, 401);
  const newToken = jwt.sign({ v: 1 }, process.env.JWT_SECRET, { subject: "0123456789abcdef01234567" });
  assert.equal((await fetch(base + "/private", { headers: { Authorization: "Bearer " + newToken } })).status, 200);
});
