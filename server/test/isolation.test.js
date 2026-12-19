require("dotenv").config({ quiet: true });
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const mongoose = require("mongoose");
const User = require("../models/User");
const Application = require("../models/Application");

const base = "http://localhost:5000/api";

test("Users cannot access each other's applications", async () => {
  const users = [];
  const password = randomUUID() + "Aa1!";

  async function createAccount() {
    const email = "hirevia-test-" + randomUUID() + "@example.com";

    const registered = await fetch(base + "/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Isolation Test", email, password })
    });

    assert.equal(registered.status, 201);
    const data = await registered.json();
    users.push({ id: data.user.id, email });

    const login = await fetch(base + "/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    assert.equal(login.status, 200);
    return (await login.json()).token;
  }

  await mongoose.connect(process.env.MONGODB_URI);

  try {
    const tokenA = await createAccount();
    const tokenB = await createAccount();

    const headersA = {
      Authorization: "Bearer " + tokenA,
      "Content-Type": "application/json"
    };

    const headersB = {
      Authorization: "Bearer " + tokenB,
      "Content-Type": "application/json"
    };

    const created = await fetch(base + "/applications", {
      method: "POST",
      headers: headersA,
      body: JSON.stringify({
        company: "Isolation Test",
        role: "Test Engineer",
        status: "Applied"
      })
    });

    assert.equal(created.status, 201);
    const id = (await created.json()).application._id;
    const url = base + "/applications/" + id;

    assert.equal((await fetch(url, { headers: headersB })).status, 404);

    const update = await fetch(url, {
      method: "PATCH",
      headers: headersB,
      body: JSON.stringify({ status: "Offer" })
    });
    assert.equal(update.status, 404);

    assert.equal((await fetch(url, {
      method: "DELETE",
      headers: headersB
    })).status, 404);

    const ownerView = await fetch(url, { headers: headersA });
    assert.equal(ownerView.status, 200);
    assert.equal((await ownerView.json()).application.status, "Applied");
  } finally {
    try {
      for (const user of users) {
        await Application.deleteMany({ user: user.id });
        await User.deleteOne({ _id: user.id, email: user.email });
      }
    } finally {
      await mongoose.disconnect();
    }
  }
});
