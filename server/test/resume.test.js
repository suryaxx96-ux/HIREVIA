require("dotenv").config({ quiet: true });
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const Resume = require("../models/Resume");
const Application = require("../models/Application");
const { connectToTestDatabase } = require("./testDatabase");

test("Resume lifecycle and ownership", async () => {
  assert.notEqual(process.env.NODE_ENV, "production");

  const users = [];
  const base = "http://localhost:5000/api";
  const password = randomUUID() + "Aa1!";

  async function call(path, method = "GET", token, body) {
    return fetch(base + path, {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {})
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
  }

  async function register() {
    const email = "hirevia-test-" + randomUUID() + "@example.com";
    const user = await User.create({
      name: "Resume Test",
      email,
      passwordHash: await bcrypt.hash(password, 10),
      emailVerified: true
    });
    users.push({ id: user.id, email });

    const login = await call("/auth/login", "POST", null, {
      email, password
    });
    assert.equal(login.status, 200);
    return (await login.json()).token;
  }

  await connectToTestDatabase();

  try {
    const owner = await register();
    const other = await register();
    const title = "Engineering Resume";

    const created = await call("/resumes", "POST", owner, {
      title,
      content: "Sample React and Node.js experience."
    });
    assert.equal(created.status, 201);

    const { resume } = await created.json();

    const foreignUpdate = await call(
      "/resumes/" + resume._id, "PATCH", other,
      { content: "Unauthorized edit" }
    );
    assert.equal(foreignUpdate.status, 404);

    const denied = await call("/applications", "POST", other, {
      company: "Test Company",
      role: "Engineer",
      resumeVersion: title
    });
    assert.equal(denied.status, 400);

    const application = await call("/applications", "POST", owner, {
      company: "Test Company",
      role: "Engineer",
      resumeVersion: title
    });
    assert.equal(application.status, 201);

    const linkedDelete = await call(
      "/resumes/" + resume._id, "DELETE", owner
    );
    assert.equal(linkedDelete.status, 409);

    const { application: item } = await application.json();

    const unlink = await call(
      "/applications/" + item._id, "PATCH", owner,
      { resumeVersion: "" }
    );
    assert.equal(unlink.status, 200);

    const deleted = await call(
      "/resumes/" + resume._id, "DELETE", owner
    );
    assert.equal(deleted.status, 200);
  } finally {
    try {
      for (const user of users) {
        await Application.deleteMany({ user: user.id });
        await Resume.deleteMany({ user: user.id });
        await User.deleteOne({ _id: user.id, email: user.email });
      }
    } finally {
      await mongoose.disconnect();
    }
  }
});
