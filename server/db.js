const mongoose = require("mongoose");

mongoose.set("bufferCommands", false);

mongoose.connection.on("disconnected", () => {
  console.warn("MongoDB disconnected. Waiting for recovery.");
});

mongoose.connection.on("reconnected", () => {
  console.log("MongoDB reconnected successfully");
});

mongoose.connection.on("error", error => {
  console.error("MongoDB connection error:", error.name);
});

async function connectDB() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing");
  }

  if (mongoose.connection.readyState === 1) return;

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 15000
  });

  console.log("MongoDB connected successfully");
}

module.exports = connectDB;
