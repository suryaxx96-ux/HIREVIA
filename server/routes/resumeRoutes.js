const express = require("express");
const mongoose = require("mongoose");
const Resume = require("../models/Resume");
const Application = require("../models/Application");
const authenticate = require("../middleware/authenticate");

const router = express.Router();
router.use(authenticate);

router.param("id", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: "Invalid resume ID" });
  }
  next();
});

router.post("/", async (req, res) => {
  const { title, content } = req.body || {};

  if (typeof title !== "string" || !title.trim() ||
      title.trim().length > 120 ||
      typeof content !== "string" || !content.trim() ||
      content.length > 30000) {
    return res.status(400).json({ message: "Valid title and content required" });
  }

  try {
    const resume = await Resume.create({
      user: req.userId,
      title: title.trim(),
      content: content.trim()
    });
    return res.status(201).json({ success: true, resume });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "Resume title already exists" });
    }
    return res.status(500).json({ message: "Resume creation failed" });
  }
});

router.get("/", async (req, res) => {
  try {
    const resumes = await Resume.find({ user: req.userId })
      .sort({ updatedAt: -1 });
    return res.json({ success: true, resumes });
  } catch {
    return res.status(500).json({ message: "Resume lookup failed" });
  }
});

router.patch("/:id", async (req, res) => {
  const { content } = req.body || {};

  if (typeof content !== "string" || !content.trim() ||
      content.length > 30000) {
    return res.status(400).json({ message: "Valid resume content required" });
  }

  try {
    const resume = await Resume.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      { $set: { content: content.trim() } },
      { returnDocument: "after", runValidators: true }
    );
    if (!resume) return res.status(404).json({ message: "Resume not found" });
    return res.json({ success: true, resume });
  } catch {
    return res.status(500).json({ message: "Resume update failed" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const resume = await Resume.findOne({
      _id: req.params.id,
      user: req.userId
    });

    if (!resume) return res.status(404).json({ message: "Resume not found" });

    const linked = await Application.exists({
      user: req.userId,
      resumeVersion: resume.title
    });

    if (linked) {
      return res.status(409).json({
        message: "Unlink this resume from applications before deleting it"
      });
    }

    await Resume.deleteOne({ _id: resume.id, user: req.userId });
    return res.json({ success: true, message: "Resume deleted" });
  } catch {
    return res.status(500).json({ message: "Resume deletion failed" });
  }
});

module.exports = router;
