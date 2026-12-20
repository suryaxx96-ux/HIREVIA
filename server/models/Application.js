const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  company: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  role: {
    type: String,
    required: true,
    trim: true,
    maxlength: 160
  },
  status: {
    type: String,
    enum: ["Saved", "Applied", "Interview", "Offer", "Rejected"],
    default: "Saved"
  },
  statusHistory: [{
    status: { type: String, enum: ["Saved", "Applied", "Interview", "Offer", "Rejected"], required: true },
    changedAt: { type: Date, required: true }
  }],
  appliedAt: Date,
  interviewAt: Date,
  followUpAt: Date,
  followUpCompletedAt: Date,
  resumeVersion: { type: String, maxlength: 120 },
  jobDescription: { type: String, maxlength: 30000 },
  notes: { type: String, maxlength: 10000 }
}, { timestamps: true });

module.exports = mongoose.model("Application", applicationSchema);
