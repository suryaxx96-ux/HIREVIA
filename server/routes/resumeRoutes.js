const express = require("express");
const mongoose = require("mongoose");
const Resume = require("../models/Resume");
const Application = require("../models/Application");
const authenticate = require("../middleware/authenticate");

const router = express.Router();
router.use(authenticate);
const maxFileBytes = 5 * 1024 * 1024;
const allowedExtensions = new Set(["pdf", "doc", "docx", "txt"]);
const createFields = new Set(["title", "category", "content", "fileName", "fileType", "fileData"]);
const updateFields = new Set(["category", "content", "fileName", "fileType", "fileData"]);

function validateAttachment(fileName, fileType, fileData) {
  if (!fileName && !fileData) return true;
  if (typeof fileName !== "string" || typeof fileType !== "string" || typeof fileData !== "string") return false;
  const extension = fileName.split(".").pop().toLowerCase();
  if (!allowedExtensions.has(extension)) return false;
  const match = fileData.match(/^data:([^;,]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match || match[1] !== fileType) return false;
  return Buffer.from(match[2], "base64").length <= maxFileBytes;
}

router.param("id", (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) {
    return res.status(400).json({ message: "Invalid resume ID" });
  }
  next();
});

router.post("/", async (req, res) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      Object.keys(body).some(key => !createFields.has(key))) {
    return res.status(400).json({ message: "Invalid resume details" });
  }
  const { title, category = "Resume", content = "", fileName = "", fileType = "", fileData = "" } = body;

  if (typeof title !== "string" || !title.trim() || title.trim().length > 120 ||
      !Resume.categories.includes(category) || typeof content !== "string" || content.length > 30000 ||
      typeof fileName !== "string" || fileName.length > 255 ||
      typeof fileType !== "string" || fileType.length > 120 ||
      (!content.trim() && !fileData) || !validateAttachment(fileName, fileType, fileData)) {
    return res.status(400).json({ message: "Add a title and resume text or a supported document up to 5 MB" });
  }

  try {
    const resume = await Resume.create({
      user: req.userId, title: title.trim(), category, content: content.trim(), fileName, fileType, fileData
    });
    return res.status(201).json({ success: true, resume });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "Resume title already exists" });
    if (["ValidationError", "CastError"].includes(error.name)) {
      return res.status(400).json({ message: "Invalid resume details" });
    }
    return res.status(500).json({ message: "Resume creation failed" });
  }
});

router.get("/", async (req, res) => {
  try {
    const resumes = await Resume.find({ user: req.userId }).sort({ updatedAt: -1 });
    return res.json({ success: true, resumes });
  } catch {
    return res.status(500).json({ message: "Resume lookup failed" });
  }
});

router.patch("/:id", async (req, res) => {
  const body = req.body;
  if (!body || typeof body !== "object" || Array.isArray(body) ||
      !Object.keys(body).length || Object.keys(body).some(key => !updateFields.has(key))) {
    return res.status(400).json({ message: "Add valid resume details to update" });
  }
  const { category, content, fileName, fileType, fileData } = body;
  const set = {};
  if (content !== undefined) {
    if (typeof content !== "string" || content.length > 30000) {
      return res.status(400).json({ message: "Resume text must be 30,000 characters or fewer" });
    }
    set.content = content.trim();
  }
  if (category !== undefined) {
    if (!Resume.categories.includes(category)) return res.status(400).json({ message: "Choose a valid document category" });
    set.category = category;
  }
  if (fileData !== undefined || fileName !== undefined || fileType !== undefined) {
    if (fileName !== undefined && (typeof fileName !== "string" || fileName.length > 255) ||
        fileType !== undefined && (typeof fileType !== "string" || fileType.length > 120) ||
        fileData !== undefined && typeof fileData !== "string") {
      return res.status(400).json({ message: "Invalid resume document details" });
    }
    if (!validateAttachment(fileName || "", fileType || "", fileData || "")) {
      return res.status(400).json({ message: "Choose a PDF, Word, or text document up to 5 MB" });
    }
    set.fileName = fileName || "";
    set.fileType = fileType || "";
    set.fileData = fileData || "";
  }

  try {
    const resume = await Resume.findOneAndUpdate(
      { _id: req.params.id, user: req.userId }, { $set: set },
      { returnDocument: "after", runValidators: true }
    );
    if (!resume) return res.status(404).json({ message: "Resume not found" });
    return res.json({ success: true, resume });
  } catch (error) {
    if (["ValidationError", "CastError"].includes(error.name)) {
      return res.status(400).json({ message: "Invalid resume details" });
    }
    return res.status(500).json({ message: "Resume update failed" });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const resume = await Resume.findOne({ _id: req.params.id, user: req.userId });
    if (!resume) return res.status(404).json({ message: "Resume not found" });
    const linked = await Application.exists({ user: req.userId, resumeVersion: resume.title });
    if (linked) return res.status(409).json({ message: "Unlink this resume from applications before deleting it" });
    await Resume.deleteOne({ _id: resume.id, user: req.userId });
    return res.json({ success: true, message: "Resume deleted" });
  } catch {
    return res.status(500).json({ message: "Resume deletion failed" });
  }
});

module.exports = router;
