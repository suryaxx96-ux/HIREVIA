const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

async function authenticate(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/i)?.[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "Authentication required"
    });
  }

  let payload;

  try {
    payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"]
    });
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token"
    });
  }

  if (!payload || typeof payload !== "object" ||
      !mongoose.isObjectIdOrHexString(payload.sub)) {
    return res.status(401).json({
      success: false,
      message: "Invalid token subject"
    });
  }

  try {
    const exists = await User.findById(payload.sub).select("+tokenVersion").lean();

    if (!exists) {
      return res.status(401).json({
        success: false,
        message: "User not found"
      });
    }

    if ((payload.v ?? 0) !== (exists.tokenVersion || 0)) {
      return res.status(401).json({ success: false, message: "Session expired" });
    }
    req.userId = payload.sub;
  } catch {
    return res.status(503).json({
      success: false,
      message: "Authentication service unavailable"
    });
  }

  next();
}

module.exports = authenticate;
