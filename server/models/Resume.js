const mongoose = require("mongoose");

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
  content: {
    type: String,
    required: true,
    trim: true,
    maxlength: 30000
  }
}, { timestamps: true });

resumeSchema.index({ user: 1, title: 1 }, { unique: true });

module.exports = mongoose.model("Resume", resumeSchema);
