const mongoose = require("mongoose");

const categories = ["Resume", "CV", "Cover Letter", "Portfolio", "Other"];
const resumeSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  },
  title: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  category: { type: String, enum: categories, default: "Resume" },
  content: { type: String, default: "", trim: true, maxlength: 30000 },
  fileName: { type: String, trim: true, maxlength: 255, default: "" },
  fileType: { type: String, trim: true, maxlength: 120, default: "" },
  fileData: { type: String, default: "" }
}, { timestamps: true });

resumeSchema.index({ user: 1, title: 1 }, { unique: true });

const Resume = mongoose.model("Resume", resumeSchema);
Resume.categories = categories;
module.exports = Resume;
