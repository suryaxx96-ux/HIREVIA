const express = require("express");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const { isStrongPassword } = require("../services/passwordPolicy");
const { decryptSecret, verifyTotp, hashBackupCode, hashChallengeId, createLoginChallenge, createSessionToken } = require("../services/twoFactor");
const { rateLimit } = require("express-rate-limit");
const {
  VERIFICATION_LIFETIME_MS,
  hashVerificationToken,
  createVerificationToken,
  sendVerificationEmail,
  verificationConfig
} = require("../services/emailVerification");

const router = express.Router();
const verificationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many verification attempts. Try again later." }
});
const twoFactorLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 8,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { success: false, message: "Too many verification attempts. Wait a while, then try again." }
});

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (
      typeof name !== "string" ||
      name.trim().length < 2 ||
      name.trim().length > 80 ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid name and email address."
      });
    }

    if (!isStrongPassword(password) || Buffer.byteLength(password, "utf8") > 72) {
      return res.status(400).json({
        success: false,
        message: "Use a password with 8+ characters, uppercase and lowercase letters, a number, and a symbol (maximum 72 UTF-8 bytes)."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const mailConfig = verificationConfig();
    if (!mailConfig) {
      return res.status(503).json({ success: false, message: "Email verification is not configured yet." });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const verification = createVerificationToken();

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      emailVerified: false,
      emailVerificationTokenHash: verification.hash,
      emailVerificationExpiresAt: new Date(Date.now() + VERIFICATION_LIFETIME_MS)
    });

    try {
      await sendVerificationEmail(mailConfig, normalizedEmail, verification.token);
    } catch (error) {
      console.error("Verification email delivery failed:", error.name);
      return res.status(503).json({ success: false, code: "VERIFICATION_EMAIL_FAILED",
        message: "Your account was created, but the verification email could not be sent. Use the resend option to try again." });
    }

    return res.status(201).json({
      success: true,
      message: "Check your email for a verification link to finish creating your account.",
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Invalid user details"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Registration failed"
    });
  }
});

router.post("/verify-email", verificationLimiter, async (req, res) => {
  const token = req.body?.token;
  if (typeof token !== "string" || !/^[a-f0-9]{64}$/.test(token)) {
    return res.status(400).json({ success: false, message: "This verification link is invalid or expired." });
  }
  try {
    const user = await User.findOneAndUpdate({
      emailVerificationTokenHash: hashVerificationToken(token),
      emailVerificationExpiresAt: { $gt: new Date() },
      emailVerified: false
    }, {
      $set: { emailVerified: true },
      $unset: { emailVerificationTokenHash: 1, emailVerificationExpiresAt: 1 }
    }, { returnDocument: "after" });
    if (!user) return res.status(400).json({ success: false, message: "This verification link is invalid or expired." });
    return res.json({ success: true, message: "Email verified. You can now sign in." });
  } catch {
    return res.status(500).json({ success: false, message: "Email verification failed. Please try again." });
  }
});

router.post("/resend-verification", verificationLimiter, async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    return res.status(400).json({ success: false, message: "Enter a valid email address." });
  }
  const mailConfig = verificationConfig();
  if (!mailConfig) return res.status(503).json({ success: false, message: "Email verification is not configured yet." });
  res.json({ success: true, message: "If an unverified account exists for this email, a new verification link will be sent." });
  (async () => {
    const verification = createVerificationToken();
    const user = await User.findOneAndUpdate({ email, emailVerified: false }, {
      $set: {
        emailVerificationTokenHash: verification.hash,
        emailVerificationExpiresAt: new Date(Date.now() + VERIFICATION_LIFETIME_MS)
      }
    }, { returnDocument: "after" }).select("email");
    if (user) await sendVerificationEmail(mailConfig, user.email, verification.token);
  })().catch(error => console.error("Verification email resend failed:", error.name));
});

const jwt = require("jsonwebtoken");
const authenticate = require("../middleware/authenticate");

router.post("/login", async (req, res) => {
  const { email, password } = req.body || {};

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    return res.status(400).json({
      success: false,
      message: "Valid email and password required"
    });
  }

  try {
    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select("+passwordHash +tokenVersion +googleSubject +twoFactorEnabled");

    if (!user || !user.passwordHash || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    if (!user.emailVerified) {
      return res.status(403).json({ success: false, code: "EMAIL_NOT_VERIFIED",
        message: "Verify your email to sign in." });
    }

    if (user.twoFactorEnabled) return res.json(await createLoginChallenge(user));

    const token = await createSessionToken(user, req.get("user-agent"));

    return res.json({
      success: true,
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        googleConnected: Boolean(user.googleSubject)
      }
    });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Login failed"
    });
  }
});

router.post("/login/2fa", twoFactorLoginLimiter, async (req, res) => {
  const { challengeToken, code } = req.body || {};
  if (typeof challengeToken !== "string" || challengeToken.length > 2048 || typeof code !== "string" || code.length > 64) {
    return res.status(400).json({ success: false, message: "Enter your verification code and sign in again." });
  }

  try {
    const challenge = jwt.verify(challengeToken, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    if (challenge.purpose !== "two-factor" || typeof challenge.jti !== "string" || !mongoose.isObjectIdOrHexString(challenge.sub)) {
      return res.status(401).json({ success: false, message: "This verification request expired. Sign in again." });
    }
    const user = await User.findById(challenge.sub).select(
      "+tokenVersion +twoFactorEnabled +twoFactorSecretEncrypted +twoFactorBackupCodeHashes +twoFactorChallengeHash +twoFactorChallengeExpiresAt +googleSubject"
    );
    if (!user || !user.twoFactorEnabled || user.tokenVersion !== (challenge.v || 0) ||
        user.twoFactorChallengeHash !== hashChallengeId(challenge.jti) ||
        !user.twoFactorChallengeExpiresAt || user.twoFactorChallengeExpiresAt <= new Date()) {
      return res.status(401).json({ success: false, message: "This verification request expired. Sign in again." });
    }

    let backupHash = "";
    const secret = decryptSecret(user.twoFactorSecretEncrypted);
    if (!verifyTotp(secret, code)) {
      backupHash = hashBackupCode(code);
      if (!backupHash || !(user.twoFactorBackupCodeHashes || []).includes(backupHash)) {
        return res.status(401).json({ success: false, message: "That code is not valid. Try again." });
      }
    }

    const filter = {
      _id: user._id,
      twoFactorEnabled: true,
      twoFactorChallengeHash: hashChallengeId(challenge.jti),
      twoFactorChallengeExpiresAt: { $gt: new Date() }
    };
    const update = { $unset: { twoFactorChallengeHash: 1, twoFactorChallengeExpiresAt: 1 } };
    if (backupHash) {
      filter.twoFactorBackupCodeHashes = backupHash;
      update.$pull = { twoFactorBackupCodeHashes: backupHash };
    }
    const accepted = await User.findOneAndUpdate(filter, update, { returnDocument: "after" });
    if (!accepted) return res.status(401).json({ success: false, message: "This code or verification request has already been used." });

    return res.json({
      success: true,
      token: await createSessionToken(user, req.get("user-agent")),
      user: { id: user.id, name: user.name, email: user.email, googleConnected: Boolean(user.googleSubject) }
    });
  } catch {
    return res.status(401).json({ success: false, message: "That code or verification request is not valid. Sign in again." });
  }
});

router.get("/me", authenticate, async (req, res) => {
  try {
    const user = await User.findById(req.userId).select("+googleSubject");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "User not found"
      });
    }

    return res.json({ success: true, user: { id: user.id, name: user.name, email: user.email, googleConnected: Boolean(user.googleSubject) } });
  } catch {
    return res.status(500).json({
      success: false,
      message: "Profile lookup failed"
    });
  }
});

module.exports = router;
