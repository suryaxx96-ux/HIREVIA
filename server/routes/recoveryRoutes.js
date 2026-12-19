const express = require("express");
const bcrypt = require("bcryptjs");
const { rateLimit } = require("express-rate-limit");
const User = require("../models/User");
const { isStrongPassword } = require("../services/passwordPolicy");
const { RESET_LIFETIME_MS, hashResetToken, createResetToken, recoveryConfig, sendResetEmail } = require("../services/passwordRecovery");

const router = express.Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: "draft-7", legacyHeaders: false,
  message: { success: false, message: "Too many recovery attempts. Try again later." }
});

router.post("/forgot-password", limiter, (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return res.status(400).json({ success: false, message: "Enter a valid email address." });
  }
  const config = recoveryConfig();
  if (!config) {
    return res.status(503).json({ success: false, message: "Password recovery is temporarily unavailable." });
  }

  // Reply before delivery so the response does not reveal whether an account exists.
  res.json({ success: true, message: "If an account exists for this email, a reset link will arrive shortly." });
  (async () => {
    const { token, hash } = createResetToken();
    const user = await User.findOneAndUpdate({ email }, {
      $set: { resetTokenHash: hash, resetExpiresAt: new Date(Date.now() + RESET_LIFETIME_MS) }
    }, { returnDocument: "after" }).select("email");
    if (user) await sendResetEmail(config, user.email, token);
  })().catch(error => console.error("Password recovery delivery failed:", error.name));
});

router.post("/reset-password", limiter, async (req, res) => {
  const { token, password } = req.body || {};
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    return res.status(400).json({ success: false, message: "This reset link is invalid or expired. Request a new one." });
  }
  if (!isStrongPassword(password) || Buffer.byteLength(password, "utf8") > 72) {
    return res.status(400).json({ success: false, message: "Use a password with 12+ characters, uppercase and lowercase letters, a number, and a symbol (maximum 72 UTF-8 bytes)." });
  }
  try {
    const match = { resetTokenHash: hashResetToken(token), resetExpiresAt: { $gt: new Date() } };
    if (!(await User.exists(match))) {
      return res.status(400).json({ success: false, message: "This reset link is invalid or expired. Request a new one." });
    }
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.findOneAndUpdate(
      { ...match, resetExpiresAt: { $gt: new Date() } },
      { $set: { passwordHash }, $unset: { resetTokenHash: 1, resetExpiresAt: 1 }, $inc: { tokenVersion: 1 } }
    );
    if (!user) {
      return res.status(400).json({ success: false, message: "This reset link is invalid or expired. Request a new one." });
    }
    return res.json({ success: true, message: "Password updated. Please sign in." });
  } catch {
    return res.status(500).json({ success: false, message: "Password reset failed. Please try again." });
  }
});

module.exports = router;
