const { test } = require("node:test");
const assert = require("node:assert/strict");

const base = "http://localhost:5000/api";

test("Authenticated application lifecycle", async () => {
  const loginResponse = await fetch(base + "/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: process.env.TEST_EMAIL,
      password: process.env.TEST_PASSWORD
    })
  });

  assert.equal(loginResponse.status, 200);
  const { token } = await loginResponse.json();

  const headers = {
    "Content-Type": "application/json",
    Authorization: "Bearer " + token
  };

  let id;

  try {
    const created = await fetch(base + "/applications", {
      method: "POST",
      headers,
      body: JSON.stringify({
        company: "HIREVIA Test",
        role: "Test Engineer",
        status: "Applied"
      })
    });

    assert.equal(created.status, 201);
    const data = await created.json();
    id = data.application._id;

    const updated = await fetch(base + "/applications/" + id, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ status: "Interview" })
    });

    assert.equal(updated.status, 200);
    assert.equal((await updated.json()).application.status, "Interview");

    const fetched = await fetch(base + "/applications/" + id, { headers });
    assert.equal(fetched.status, 200);
  } finally {
    if (id) {
      const deleted = await fetch(base + "/applications/" + id, {
        method: "DELETE",
        headers
      });
      assert.equal(deleted.status, 200);
    }
  }
});
