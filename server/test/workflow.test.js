require("dotenv").config({ quiet: true });
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const Application = require("../models/Application");
const { connectToTestDatabase } = require("./testDatabase");

const base = "http://localhost:5000/api";

test("Authenticated application lifecycle", async () => {
  const email = "hirevia-workflow-test-" + randomUUID() + "@example.com";
  const password = randomUUID() + "Aa1!";
  let user;
  let id;

  try {
    await connectToTestDatabase();
    user = await User.create({
      name: "Workflow Test",
      email,
      passwordHash: await bcrypt.hash(password, 10),
      emailVerified: true
    });

    const loginResponse = await fetch(base + "/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    assert.equal(loginResponse.status, 200);
    const { token } = await loginResponse.json();
    const headers = {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token
    };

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
    id = (await created.json()).application._id;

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
    try {
      if (id) await Application.deleteOne({ _id: id, user: user?.id });
      if (user) await User.deleteOne({ _id: user.id, email });
    } finally {
      if (mongoose.connection.readyState) await mongoose.disconnect();
    }
  }
});
