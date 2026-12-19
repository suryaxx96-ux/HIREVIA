import test from "node:test";
import assert from "node:assert/strict";
import { validateAuthForm } from "../src/authValidation.js";

const valid = { name: "Alex Taylor", email: "alex@example.com", password: "securepass123" };

test("accepts valid login and registration details", () => {
  assert.deepEqual(validateAuthForm(valid, "login"), {});
  assert.deepEqual(validateAuthForm(valid, "register"), {});
});

test("reports missing and invalid fields", () => {
  const errors = validateAuthForm({ name: "A", email: "invalid", password: "" }, "register");
  assert.deepEqual(Object.keys(errors), ["name", "email", "password"]);
});

test("enforces registration length and bcrypt byte limit", () => {
  assert.ok(validateAuthForm({ ...valid, password: "short" }, "register").password);
  assert.ok(validateAuthForm({ ...valid, password: "é".repeat(37) }, "register").password);
  assert.equal(validateAuthForm({ ...valid, password: "é".repeat(36) }, "register").password, undefined);
});
