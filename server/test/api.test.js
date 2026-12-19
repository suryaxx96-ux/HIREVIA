const { test } = require("node:test");
const assert = require("node:assert/strict");

const base = "http://localhost:5000";

test("Health endpoint reports connected database", async () => {
  const response = await fetch(base + "/api/health");
  const data = await response.json();

  assert.equal(response.status, 200);
  assert.equal(data.database, "connected");
});

test("Applications require authentication", async () => {
  const response = await fetch(base + "/api/applications");
  assert.equal(response.status, 401);
});

test("Registration rejects invalid input", async () => {
  const response = await fetch(base + "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: "",
      email: "invalid",
      password: "short"
    })
  });

  assert.equal(response.status, 400);
});

test("Unknown routes return 404", async () => {
  const response = await fetch(base + "/api/unknown");
  assert.equal(response.status, 404);
});

test("Invalid bearer tokens are rejected", async () => {
  const response = await fetch(base + "/api/applications", {
    headers: { Authorization: "Bearer invalid-token" }
  });

  assert.equal(response.status, 401);
});

test("Malformed JSON returns 400", async () => {
  const response = await fetch(base + "/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: "{"
  });

  assert.equal(response.status, 400);
});
