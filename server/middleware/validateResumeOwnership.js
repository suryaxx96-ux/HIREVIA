const Resume = require("../models/Resume");

async function validateResumeOwnership(req, res, next) {
  const title = req.body?.resumeVersion;

  if (title === undefined || title === "") {
    return next();
  }

  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).json({
      success: false,
      message: "Invalid resume version."
    });
  }

  try {
    const resume = await Resume.exists({
      user: req.userId,
      title: title.trim()
    });

    if (!resume) {
      return res.status(400).json({
        success: false,
        message: "Resume version does not belong to this account."
      });
    }

    req.body.resumeVersion = title.trim();
  } catch {
    return res.status(503).json({
      success: false,
      message: "Resume validation unavailable."
    });
  }

  next();
}

module.exports = validateResumeOwnership;
