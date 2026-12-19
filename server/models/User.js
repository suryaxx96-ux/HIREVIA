const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  },
  // Existing accounts remain active. New password accounts set this to false until verified.
  emailVerified: { type: Boolean, default: true },
  emailVerificationTokenHash: { type: String, select: false },
  emailVerificationExpiresAt: { type: Date, select: false },
  googleSubject: { type: String, unique: true, sparse: true, select: false },
  tokenVersion: { type: Number, default: 0, select: false },
  activeSessions: {
    type: [{
      id: { type: String, required: true },
      createdAt: { type: Date, required: true },
      userAgent: { type: String, maxlength: 300, default: "" }
    }],
    default: []
  },
  twoFactorEnabled: { type: Boolean, default: false },
  twoFactorSecretEncrypted: { type: String, select: false },
  twoFactorPendingSecretEncrypted: { type: String, select: false },
  twoFactorPendingExpiresAt: { type: Date, select: false },
  twoFactorBackupCodeHashes: { type: [String], default: undefined, select: false },
  twoFactorChallengeHash: { type: String, select: false },
  twoFactorChallengeExpiresAt: { type: Date, select: false },
  resetTokenHash: { type: String, select: false, index: { sparse: true } },
  resetExpiresAt: { type: Date, select: false },
  passwordHash: {
    type: String,
    required: function () { return !this.googleSubject; },
    select: false
  }
}, {
  timestamps: true
});

module.exports = mongoose.model("User", userSchema);
