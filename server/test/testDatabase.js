const mongoose = require("mongoose");

async function connectToTestDatabase() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Database-backed tests cannot run in production mode.");
  }

  const uri = process.env.MONGODB_URI;
  if (typeof uri !== "string" || !uri) {
    throw new Error("Set MONGODB_URI to a dedicated test database before running database-backed tests.");
  }

  let databaseName;
  try {
    databaseName = decodeURIComponent(new URL(uri).pathname.replace(/^\/+/, ""));
  } catch {
    throw new Error("MONGODB_URI must be a valid MongoDB connection string.");
  }

  if (!/(?:^|[-_])test(?:$|[-_])/i.test(databaseName)) {
    throw new Error("Refusing database-backed tests: the database name must clearly identify a test database (for example, hirevia_test).");
  }

  await mongoose.connect(uri);
}

module.exports = { connectToTestDatabase };
