const express = require("express");
const { rateLimit } = require("express-rate-limit");
const User = require("../models/User");
const authenticate = require("../middleware/authenticate");
const { googleClientId, allowedGoogleOrigin, verifyGoogleCredential } = require("../services/googleIdentity");
const { createLoginChallenge, createSessionToken } = require("../services/twoFactor");

const router = express.Router();
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: "draft-7", legacyHeaders: false,
  message: { success: false, message: "Too many Google sign-in attempts. Try again later." } });

function requireBrowserOrigin(req, res, next) {
  if (!googleClientId()) return res.status(503).json({ success: false, message: "Google sign-in is not configured." });
  if (!req.is("application/json") || req.get("X-Hirevia-Request") !== "google" ||
      !allowedGoogleOrigin(req.get("Origin"))) {
    return res.status(403).json({ success: false, message: "Invalid request origin." });
  }
  next();
}

function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, googleConnected: true };
}

router.get("/google/config", (req, res) => {
  res.json({ enabled: Boolean(googleClientId()), clientId: googleClientId() });
});

router.post("/google", limiter, requireBrowserOrigin, async (req, res) => {
  const identity = await verifyGoogleCredential(req.body?.credential);
  if (!identity) return res.status(401).json({ success: false, message: "Google credential could not be verified." });
  try {
    let user = await User.findOne({ googleSubject: identity.subject }).select("+tokenVersion +twoFactorEnabled");
    if (!user) {
      const existing = await User.exists({ email: identity.email });
      if (existing) return res.status(409).json({ success: false,
        message: "Sign in with your password, then link Google from your dashboard." });
      user = await User.create({ name: identity.name || identity.email.split("@")[0].slice(0, 80),
        email: identity.email, googleSubject: identity.subject });
    }
    if (user.twoFactorEnabled) return res.json(await createLoginChallenge(user));
    const token = await createSessionToken(user, req.get("user-agent"));
    return res.json({ success: true, token, user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "Account already exists. Please try signing in again." });
    return res.status(500).json({ success: false, message: "Google sign-in failed." });
  }
});

router.post("/google/link", limiter, requireBrowserOrigin, authenticate, async (req, res) => {
  const identity = await verifyGoogleCredential(req.body?.credential);
  if (!identity) return res.status(401).json({ success: false, message: "Google credential could not be verified." });
  try {
    const user = await User.findOneAndUpdate({
      _id: req.userId, email: identity.email,
      $or: [{ googleSubject: { $exists: false } }, { googleSubject: null }, { googleSubject: identity.subject }]
    }, { $set: { googleSubject: identity.subject } }, { returnDocument: "after" });
    if (!user) return res.status(409).json({ success: false,
      message: "Use the Google account matching your HIREVIA email." });
    return res.json({ success: true, user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "Google account is already linked." });
    return res.status(500).json({ success: false, message: "Google linking failed." });
  }
});

module.exports = router;
