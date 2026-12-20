const statuses = ["Saved", "Applied", "Interview", "Offer", "Rejected"];

const limits = {
  company: 120,
  role: 160,
  resumeVersion: 120,
  jobDescription: 30000,
  notes: 10000
};

const dateFields = ["appliedAt", "interviewAt", "followUpAt", "followUpCompletedAt"];
const allowedFields = [...Object.keys(limits), ...dateFields, "status"];

function validateApplication(req, res, next) {
  const body = req.body;

  function invalid(message) {
    return res.status(400).json({ success: false, message });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return invalid("A valid application object is required.");
  }

  const keys = Object.keys(body);

  if (!keys.length || keys.some(key => !allowedFields.includes(key))) {
    return invalid("Empty request or unsupported fields.");
  }

  if (req.method === "POST") {
    for (const key of ["company", "role"]) {
      if (typeof body[key] !== "string" || !body[key].trim()) {
        return invalid(key + " is required.");
      }
    }
  }

  for (const [key, max] of Object.entries(limits)) {
    if (!Object.hasOwn(body, key)) continue;

    if (typeof body[key] !== "string" || body[key].length > max) {
      return invalid("Invalid " + key + ".");
    }

    if (["company", "role"].includes(key) && !body[key].trim()) {
      return invalid(key + " cannot be empty.");
    }
  }

  if (Object.hasOwn(body, "status") && !statuses.includes(body.status)) {
    return invalid("Invalid application status.");
  }

  for (const key of dateFields) {
    if (!Object.hasOwn(body, key) || body[key] === null) continue;

    if (typeof body[key] !== "string" ||
        !Number.isFinite(Date.parse(body[key]))) {
      return invalid("Invalid " + key + ".");
    }
  }

  next();
}

module.exports = validateApplication;
