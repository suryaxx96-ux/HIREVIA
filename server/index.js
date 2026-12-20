const { helmet, authLimiter } = require("./middleware/security");
require("dotenv").config({ quiet: true });
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error("JWT_SECRET must be at least 32 characters");

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const connectDB = require("./db");
const User = require("./models/User");
const authRoutes = require("./routes/authRoutes");

const app = express();
// Render terminates TLS at its trusted ingress proxy and forwards client IPs.
// Trust the single proxy hop so rate limiting can safely use req.ip.
app.set("trust proxy", 1);
const PORT = process.env.PORT || 5000;

app.use(helmet({
  crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
  contentSecurityPolicy: { directives: {
    scriptSrc: ["'self'", "https://accounts.google.com/gsi/client"],
    styleSrc: ["'self'", "'unsafe-inline'", "https://accounts.google.com/gsi/style"],
    frameSrc: ["'self'", "https://accounts.google.com"],
    connectSrc: ["'self'", "https://accounts.google.com"]
  } }
}));
app.use(cors({ origin: "http://localhost:5173" }));
app.use("/api/resumes", express.json({ limit: "8mb" }));
app.use(express.json({ limit: "100kb" }));

if (process.env.NODE_ENV === "production") {
  const path = require("node:path");
  app.use(express.static(path.join(__dirname, "../client/dist")));
}

app.get("/", (req, res) => {
  res.json({ message: "HIREVIA API is running" });
});

app.get("/api/health", (req, res) => {
  const connected = databaseInitialized && mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    success: connected,
    service: "HIREVIA API",
    database: connected ? "connected" : "disconnected"
  });
});


app.use(["/api/auth", "/api/applications", "/api/resumes"], (req, res, next) => {
  if (!databaseInitialized || mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      success: false,
      message: "Database temporarily unavailable. Please try again shortly."
    });
  }

  next();
});

app.use(["/api/auth/login", "/api/auth/register"], authLimiter);
app.use("/api/auth", require("./routes/googleRoutes"));
app.use("/api/auth", require("./routes/recoveryRoutes"));
app.use("/api/auth", require("./routes/twoFactorRoutes"));
app.use("/api/auth", authRoutes);
app.use("/api/resumes", require("./routes/resumeRoutes"));
app.use("/api/applications", require("./routes/applicationRoutes"));

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found"
  });
});

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);

  const status = error.type === "entity.parse.failed" ? 400
    : error.type === "entity.too.large" ? 413
    : 500;

  res.status(status).json({
    success: false,
    message: status === 400 ? "Invalid JSON"
      : status === 413 ? "Request too large"
      : "Internal server error"
  });
});


let databaseInitialized = false;

async function initializeDatabase() {
  let delay = 2000;

  while (!databaseInitialized) {
    try {
      await connectDB();
      await User.createIndexes();
      await require("./models/Resume").createIndexes();

      databaseInitialized = true;
      console.log("Database ready");
    } catch (error) {
      console.error("Database initialization failed:", error.name);
      console.log("Retrying in " + delay / 1000 + " seconds");

      await new Promise(resolve => setTimeout(resolve, delay));
      delay = Math.min(delay * 2, 30000);
    }
  }
}

app.listen(PORT, () => {
  console.log("HIREVIA server running on port " + PORT);
  initializeDatabase();
});
