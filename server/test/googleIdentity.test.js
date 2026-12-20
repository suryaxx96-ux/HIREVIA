const { test } = require("node:test");
const assert = require("node:assert/strict");
const { once } = require("node:events");
const express = require("express");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");
const User = require("../models/User");
const { googleClientId, allowedGoogleOrigin, verifyGoogleCredential } = require("../services/googleIdentity");

test("Google sign-in checks origin, verified identity, and account linking", async t => {
  const keys = ["GOOGLE_CLIENT_ID", "GOOGLE_ALLOWED_ORIGINS", "NODE_ENV", "JWT_SECRET"];
  const previous = Object.fromEntries(keys.map(key => [key, process.env[key]]));
  Object.assign(process.env, { GOOGLE_CLIENT_ID: "123-test.apps.googleusercontent.com",
    GOOGLE_ALLOWED_ORIGINS: "", NODE_ENV: "test", JWT_SECRET: "test-secret-at-least-32-characters-long" });
  t.after(() => {
    for (const key of keys) {
      if (previous[key] === undefined) delete process.env[key];
      else process.env[key] = previous[key];
    }
  });
  assert.ok(googleClientId());
  assert.ok(allowedGoogleOrigin("http://localhost:5173"));
  assert.equal(allowedGoogleOrigin("https://attacker.example"), false);
  t.mock.method(OAuth2Client.prototype, "verifyIdToken", async ({ idToken, audience }) => {
    assert.equal(audience, process.env.GOOGLE_CLIENT_ID);
    if (idToken !== "valid") throw Error("Invalid token");
    return { getPayload: () => ({ sub: "google-123", email: "alex@example.com", email_verified: true, name: "Alex" }) };
  });
  assert.equal(await verifyGoogleCredential("invalid"), null);
  let existing = false;
  const user = { id: "0123456789abcdef01234567", name: "Alex", email: "alex@example.com", tokenVersion: 0 };
  t.mock.method(User, "findOne", () => ({ select: async () => null }));
  t.mock.method(User, "exists", async () => existing);
  t.mock.method(User, "create", async () => user);
  let activeSessionId = "";
  t.mock.method(User, "updateOne", async (_filter, update) => {
    activeSessionId = update.$push.activeSessions.$each[0].id;
    return { matchedCount: 1 };
  });
  t.mock.method(User, "findById", () => ({ select: () => ({ lean: async () => ({ tokenVersion: 0,
    activeSessions: activeSessionId ? [{ id: activeSessionId }] : [] }) }) }));
  let linkMatches = false;
  t.mock.method(User, "findOneAndUpdate", async () => linkMatches ? user : null);
  const app = express();
  app.use(express.json());
  app.use("/api/auth", require("../routes/googleRoutes"));
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => server.close());
  const url = "http://127.0.0.1:" + server.address().port + "/api/auth/google";
  const post = (credential, origin) => fetch(url, { method: "POST",
    headers: { "Content-Type": "application/json", "X-Hirevia-Request": "google", Origin: origin },
    body: JSON.stringify({ credential }) });
  assert.equal((await post("valid", "https://attacker.example")).status, 403);
  assert.equal((await post("invalid", "http://localhost:5173")).status, 401);
  existing = true;
  assert.equal((await post("valid", "http://localhost:5173")).status, 409);
  existing = false;
  const response = await post("valid", "http://localhost:5173");
  assert.equal(response.status, 200);
  const data = await response.json();
  assert.equal(data.user.googleConnected, true);
  assert.equal(jwt.verify(data.token, process.env.JWT_SECRET).sub, user.id);
  const link = () => fetch(url + "/link", { method: "POST", headers: {
    "Content-Type": "application/json", "X-Hirevia-Request": "google",
    Origin: "http://localhost:5173", Authorization: "Bearer " + data.token
  }, body: JSON.stringify({ credential: "valid" }) });
  assert.equal((await link()).status, 409);
  linkMatches = true;
  assert.equal((await link()).status, 200);
});
