const express = require("express");
const { rateLimit } = require("express-rate-limit");
const User = require("../models/User");
const authenticate = require("../middleware/authenticate");
const {
  encryptSecret, decryptSecret, generateSecret, verifyTotp, authenticatorUri,
  createBackupCodes, hashBackupCode
} = require("../services/twoFactor");

const router = express.Router();
const manageLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many security attempts. Please wait and try again." }
});

router.get("/2fa/status", authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("twoFactorEnabled").lean();
    if (!user) return res.status(401).json({ success: false, message: "Sign in again to manage security." });
    return res.json({ success: true, enabled: Boolean(user.twoFactorEnabled) });
  } catch {
    return res.status(503).json({ success: false, message: "Security settings are temporarily unavailable." });
  }
});

router.post("/2fa/setup", authenticate, manageLimiter, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("+twoFactorPendingSecretEncrypted +twoFactorPendingExpiresAt");
    if (!user) return res.status(401).json({ success: false, message: "Sign in again to manage security." });
    if (user.twoFactorEnabled) return res.status(409).json({ success: false, message: "Two-factor authentication is already enabled." });

    const secret = generateSecret();
    user.twoFactorPendingSecretEncrypted = encryptSecret(secret);
    user.twoFactorPendingExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();
    return res.json({ success: true, secret, authenticatorUri: authenticatorUri(secret, user.email), expiresInMinutes: 10 });
  } catch {
    return res.status(500).json({ success: false, message: "Could not start two-factor setup. Please try again." });
  }
});

router.post("/2fa/enable", authenticate, manageLimiter, async (req, res) => {
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  if (!/^\d{6}$/.test(code)) return res.status(400).json({ success: false, message: "Enter the current six-digit code from your authenticator app." });
  try {
    const user = await User.findById(req.userId).select("+twoFactorPendingSecretEncrypted +twoFactorPendingExpiresAt");
    if (!user || !user.twoFactorPendingSecretEncrypted || !user.twoFactorPendingExpiresAt || user.twoFactorPendingExpiresAt <= new Date()) {
      return res.status(400).json({ success: false, message: "Two-factor setup expired. Start setup again." });
    }
    const secret = decryptSecret(user.twoFactorPendingSecretEncrypted);
    if (!verifyTotp(secret, code)) return res.status(400).json({ success: false, message: "That code is not valid. Check your authenticator and try again." });

    const backup = createBackupCodes();
    const enabled = await User.findOneAndUpdate({
      _id: user._id,
      twoFactorEnabled: { $ne: true },
      twoFactorPendingSecretEncrypted: user.twoFactorPendingSecretEncrypted,
      twoFactorPendingExpiresAt: { $gt: new Date() }
    }, {
      $set: {
        twoFactorEnabled: true,
        twoFactorSecretEncrypted: user.twoFactorPendingSecretEncrypted,
        twoFactorBackupCodeHashes: backup.hashes
      },
      $unset: { twoFactorPendingSecretEncrypted: 1, twoFactorPendingExpiresAt: 1 }
    }, { returnDocument: "after" });
    if (!enabled) return res.status(409).json({ success: false, message: "Setup changed or expired. Start again." });
    return res.json({ success: true, backupCodes: backup.codes });
  } catch {
    return res.status(500).json({ success: false, message: "Could not enable two-factor authentication." });
  }
});

router.post("/2fa/disable", authenticate, manageLimiter, async (req, res) => {
  const code = typeof req.body?.code === "string" ? req.body.code.trim() : "";
  if (!code) return res.status(400).json({ success: false, message: "Enter an authenticator or backup code to turn this off." });
  try {
    const user = await User.findById(req.userId).select("+twoFactorSecretEncrypted +twoFactorBackupCodeHashes");
    if (!user || !user.twoFactorEnabled || !user.twoFactorSecretEncrypted) {
      return res.status(400).json({ success: false, message: "Two-factor authentication is not enabled." });
    }
    const secret = decryptSecret(user.twoFactorSecretEncrypted);
    let backupHash = "";
    if (!verifyTotp(secret, code)) {
      backupHash = hashBackupCode(code);
      if (!backupHash || !(user.twoFactorBackupCodeHashes || []).includes(backupHash)) {
        return res.status(400).json({ success: false, message: "That code is not valid. Try the current authenticator code or a backup code." });
      }
    }
    const filter = { _id: user._id, twoFactorEnabled: true, twoFactorSecretEncrypted: user.twoFactorSecretEncrypted };
    const update = {
      $set: { twoFactorEnabled: false },
      $unset: {
        twoFactorSecretEncrypted: 1,
        twoFactorBackupCodeHashes: 1,
        twoFactorPendingSecretEncrypted: 1,
        twoFactorPendingExpiresAt: 1,
        twoFactorChallengeHash: 1,
        twoFactorChallengeExpiresAt: 1
      },
      $inc: { tokenVersion: 1 }
    };
    if (backupHash) filter.twoFactorBackupCodeHashes = backupHash;
    const disabled = await User.findOneAndUpdate(filter, update, { returnDocument: "after" });
    if (!disabled) return res.status(400).json({ success: false, message: "That code has already been used. Try another code." });
    return res.json({ success: true, message: "Two-factor authentication is off. Sign in again to continue." });
  } catch {
    return res.status(500).json({ success: false, message: "Could not turn off two-factor authentication." });
  }
});

module.exports = router;
