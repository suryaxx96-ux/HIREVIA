const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

function encryptionKey() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error("A strong JWT_SECRET is required for two-factor authentication.");
  return crypto.createHash("sha256").update("HIREVIA TOTP encryption v1:").update(secret).digest();
}

function base32Encode(buffer) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += alphabet[(value >>> (bits - 5)) & 31];
      bits -= 5;
      value &= (1 << bits) - 1;
    }
  }
  if (bits) output += alphabet[(value << (5 - bits)) & 31];
  return output;
}

function base32Decode(input) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = 0;
  let value = 0;
  const bytes = [];
  for (const char of input.replace(/=+$/g, "").toUpperCase()) {
    const index = alphabet.indexOf(char);
    if (index < 0) throw new Error("Invalid authenticator secret.");
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 255);
      bits -= 8;
      value &= (1 << bits) - 1;
    }
  }
  return Buffer.from(bytes);
}

function encryptSecret(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(part => part.toString("base64url")).join(".");
}

function decryptSecret(value) {
  if (typeof value !== "string") throw new Error("Authenticator secret is unavailable.");
  const [ivPart, tagPart, dataPart] = value.split(".");
  if (!ivPart || !tagPart || !dataPart) throw new Error("Authenticator secret is invalid.");
  const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(ivPart, "base64url"));
  decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(dataPart, "base64url")), decipher.final()]).toString("utf8");
}

function generateSecret() {
  return base32Encode(crypto.randomBytes(20));
}

function generateTotp(secret, timestamp = Date.now()) {
  const counter = Math.floor(timestamp / 30000);
  const counterBuffer = Buffer.alloc(8);
  counterBuffer.writeBigUInt64BE(BigInt(counter));
  const digest = crypto.createHmac("sha1", base32Decode(secret)).update(counterBuffer).digest();
  const offset = digest[digest.length - 1] & 15;
  const binary = ((digest[offset] & 127) << 24) | ((digest[offset + 1] & 255) << 16) |
    ((digest[offset + 2] & 255) << 8) | (digest[offset + 3] & 255);
  return String(binary % 1000000).padStart(6, "0");
}

function verifyTotp(secret, code, timestamp = Date.now()) {
  if (typeof code !== "string" || !/^\d{6}$/.test(code)) return false;
  const submitted = Buffer.from(code);
  for (const drift of [-1, 0, 1]) {
    const expected = Buffer.from(generateTotp(secret, timestamp + drift * 30000));
    if (crypto.timingSafeEqual(submitted, expected)) return true;
  }
  return false;
}

function hashChallengeId(id) {
  return crypto.createHash("sha256").update("HIREVIA 2FA challenge:").update(id).digest("hex");
}

function normalizeBackupCode(code) {
  return typeof code === "string" ? code.replace(/[^a-f0-9]/gi, "").toUpperCase() : "";
}

function hashBackupCode(code) {
  const normalized = normalizeBackupCode(code);
  if (!/^[A-F0-9]{20}$/.test(normalized)) return "";
  return crypto.createHmac("sha256", encryptionKey()).update("HIREVIA backup code:").update(normalized).digest("hex");
}

function createBackupCodes(count = 10) {
  const codes = Array.from({ length: count }, () => crypto.randomBytes(10).toString("hex").toUpperCase());
  return { codes: codes.map(code => `${code.slice(0, 5)}-${code.slice(5, 10)}-${code.slice(10, 15)}-${code.slice(15)}`), hashes: codes.map(hashBackupCode) };
}

function authenticatorUri(secret, email) {
  const label = encodeURIComponent(`HIREVIA:${email}`);
  return `otpauth://totp/${label}?secret=${secret}&issuer=HIREVIA&algorithm=SHA1&digits=6&period=30`;
}

async function createLoginChallenge(user) {
  const challengeId = crypto.randomBytes(24).toString("base64url");
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
  await User.updateOne({ _id: user._id, twoFactorEnabled: true }, {
    $set: { twoFactorChallengeHash: hashChallengeId(challengeId), twoFactorChallengeExpiresAt: expiresAt }
  });
  const challengeToken = jwt.sign({
    v: user.tokenVersion || 0,
    purpose: "two-factor",
    jti: challengeId
  }, process.env.JWT_SECRET, {
    subject: user.id,
    expiresIn: "5m",
    algorithm: "HS256"
  });
  return { success: true, requiresTwoFactor: true, challengeToken };
}

async function createSessionToken(user, userAgent = "") {
  const sessionId = crypto.randomBytes(24).toString("base64url");
  const session = {
    id: sessionId,
    createdAt: new Date(),
    userAgent: typeof userAgent === "string" ? userAgent.slice(0, 300) : ""
  };
  const saved = await User.updateOne({ _id: user._id }, {
    $push: { activeSessions: { $each: [session], $slice: -20 } }
  });
  if (!saved.matchedCount) throw new Error("Unable to create a sign-in session.");
  return jwt.sign({ v: user.tokenVersion || 0, sid: sessionId }, process.env.JWT_SECRET, {
    subject: user.id,
    expiresIn: "1h",
    algorithm: "HS256"
  });
}

module.exports = {
  encryptSecret, decryptSecret, generateSecret, generateTotp, verifyTotp,
  hashChallengeId, hashBackupCode, createBackupCodes, authenticatorUri,
  createLoginChallenge, createSessionToken
};
