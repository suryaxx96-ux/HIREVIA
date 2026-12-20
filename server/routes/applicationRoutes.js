const validateResumeOwnership = require("../middleware/validateResumeOwnership");
const validateApplication = require("../middleware/validateApplication");
const validateApplicationData = validateApplication.validateApplicationData;
const express = require("express");
const mongoose = require("mongoose");
const Application = require("../models/Application");
const Resume = require("../models/Resume");
const authenticate = require("../middleware/authenticate");

const router = express.Router();

router.use(authenticate);

router.param("id", (req, res, next, id) => {
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ message: "Invalid application ID" });
  }
  next();
});

function allowedFields(body = {}) {
  const keys = [
    "company", "role", "status", "appliedAt", "interviewAt",
    "followUpAt", "followUpCompletedAt", "resumeVersion", "jobDescription", "notes"
  ];
  return Object.fromEntries(
    keys.filter(key => Object.hasOwn(body, key)).map(key => [key, body[key]])
  );
}

function handleError(res, error) {
  const invalid = ["ValidationError", "CastError"].includes(error.name);
  return res.status(invalid ? 400 : 500).json({
    success: false,
    message: invalid ? "Invalid application details" : "Request failed"
  });
}

router.post("/", validateApplication, validateResumeOwnership, async (req, res) => {
  try {
    const fields = allowedFields(req.body || {});
    const initialStatus = fields.status || "Saved";
    const item = await Application.create({
      ...fields,
      statusHistory: [{ status: initialStatus, changedAt: new Date() }],
      user: req.userId
    });
    return res.status(201).json({ success: true, application: item });
  } catch (error) {
    return handleError(res, error);
  }
});

router.post("/import", async (req, res) => {
  const rows = req.body;
  if (!Array.isArray(rows) || rows.length < 1 || rows.length > 100) {
    return res.status(400).json({ success: false, message: "Import between 1 and 100 applications at a time." });
  }

  for (let index = 0; index < rows.length; index += 1) {
    const message = validateApplicationData(rows[index], true);
    if (message) {
      return res.status(400).json({ success: false, message: `Row ${index + 2}: ${message}` });
    }

    const title = rows[index].resumeVersion?.trim();
    if (title && !await Resume.exists({ user: req.userId, title })) {
      return res.status(400).json({ success: false, message: `Row ${index + 2}: Resume version does not belong to this account.` });
    }
  }

  try {
    const importedAt = new Date();
    const items = await Application.insertMany(rows.map(row => {
      const fields = allowedFields(row);
      return {
        ...fields,
        statusHistory: [{ status: fields.status || "Saved", changedAt: importedAt }],
        user: req.userId
      };
    }));
    return res.status(201).json({ success: true, imported: items.length, applications: items });
  } catch (error) {
    return handleError(res, error);
  }
});

router.get("/", async (req, res) => {
  try {
    const items = await Application.find({ user: req.userId })
      .sort({ createdAt: -1 });
    return res.json({ success: true, applications: items });
  } catch (error) {
    return handleError(res, error);
  }
});

router.get("/:id", async (req, res) => {
  try {
    const item = await Application.findOne({
      _id: req.params.id, user: req.userId
    });
    if (!item) return res.status(404).json({ message: "Application not found" });
    return res.json({ success: true, application: item });
  } catch (error) {
    return handleError(res, error);
  }
});

router.patch("/:id", validateApplication, validateResumeOwnership, async (req, res) => {
  try {
    const fields = allowedFields(req.body || {});
    const update = { $set: fields };
    if (Object.hasOwn(fields, "status")) {
      const current = await Application.findOne({ _id: req.params.id, user: req.userId })
        .select("status statusHistory createdAt");
      if (!current) return res.status(404).json({ message: "Application not found" });
      if (current.status !== fields.status) {
        const history = [];
        if (!current.statusHistory?.length && current.status) {
          history.push({ status: current.status, changedAt: current.createdAt || new Date() });
        }
        history.push({ status: fields.status, changedAt: new Date() });
        update.$push = { statusHistory: { $each: history } };
      }
    }
    const item = await Application.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      update,
      { returnDocument: "after", runValidators: true }
    );
    if (!item) return res.status(404).json({ message: "Application not found" });
    return res.json({ success: true, application: item });
  } catch (error) {
    return handleError(res, error);
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const item = await Application.findOneAndDelete({
      _id: req.params.id, user: req.userId
    });
    if (!item) return res.status(404).json({ message: "Application not found" });
    return res.json({ success: true, message: "Application deleted" });
  } catch (error) {
    return handleError(res, error);
  }
});

module.exports = router;
