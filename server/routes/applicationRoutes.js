const validateResumeOwnership = require("../middleware/validateResumeOwnership");
const validateApplication = require("../middleware/validateApplication");
const express = require("express");
const mongoose = require("mongoose");
const Application = require("../models/Application");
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
    const item = await Application.create({
      ...allowedFields(req.body || {}),
      user: req.userId
    });
    return res.status(201).json({ success: true, application: item });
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
    const item = await Application.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { $set: allowedFields(req.body || {}) },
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
