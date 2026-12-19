const { test } = require("node:test");
const assert = require("node:assert/strict");
const validate = require("../middleware/validateApplication");

function check(body, method = "POST") {
  let status;
  let message;
  let accepted = false;

  const res = {
    status(code) { status = code; return this; },
    json(data) { message = data.message; return this; }
  };

  validate({ body, method }, res, () => { accepted = true; });
  return { status, message, accepted };
}

test("Valid application is accepted", () => {
  assert.equal(check({ company: "Example", role: "Intern" }).accepted, true);
});

test("Missing company is rejected", () => {
  assert.equal(check({ role: "Intern" }).status, 400);
});

test("Invalid status is rejected", () => {
  assert.equal(check({ status: "Unknown" }, "PATCH").status, 400);
});

test("Ownership fields are rejected", () => {
  assert.equal(check({ user: "another-user" }, "PATCH").status, 400);
});

test("Invalid dates are rejected", () => {
  assert.equal(check({ interviewAt: "invalid-date" }, "PATCH").status, 400);
});
