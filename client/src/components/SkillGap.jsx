import { useState } from "react";
import "./SkillGap.css";

const knownSkills = [
  "JavaScript", "TypeScript", "React", "Node.js", "Express",
  "MongoDB", "SQL", "Python", "Java", "Docker", "Git",
  "AWS", "REST", "HTML", "CSS", "Redis", "Kubernetes"
];

function mentions(text, skill) {
  const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp("(^|[^a-z0-9])" + escaped + "($|[^a-z0-9])", "i")
    .test(text);
}

export default function SkillGap({ applications, onSaveNotes }) {
  const [selected, setSelected] = useState("");
  const [skills, setSkills] = useState("");
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  function compare(event) {
    event.preventDefault();
    setResult(null);
    setMessage("");

    const app = applications.find(item => item._id === selected);

    if (!app?.jobDescription?.trim()) {
      setMessage("Select an application with a saved job description.");
      return;
    }

    const required = knownSkills.filter(skill =>
      mentions(app.jobDescription, skill)
    );

    if (!required.length) {
      setMessage("No recognized skills found in this description.");
      return;
    }

    const owned = skills.split(",")
      .map(skill => skill.trim().toLowerCase())
      .filter(Boolean);

    const matched = required.filter(skill => owned.includes(skill.toLowerCase()));
    const missing = required.filter(skill => !owned.includes(skill.toLowerCase()));
    setResult({ matched, missing, required, score: Math.round((matched.length / required.length) * 100) });
  }

  async function saveMissingSkills() {
    const app = applications.find(item => item._id === selected);
    if (!app || !result?.missing.length) return;
    const note = `Skills To Develop: ${result.missing.join(", ")}`;
    const existing = (app.notes || "").trim();
    if (existing.split("\n").some(line => line.trim() === note)) {
      setMessage("These Skills Are Already In The Application Notes");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      await onSaveNotes(app._id, existing ? `${existing}\n\n${note}` : note);
      setMessage("Skill Gaps Saved To The Application Notes");
    } catch (error) {
      setMessage(error.message || "Could Not Save These Skills");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="skill-panel">
      <div className="skill-heading">
        <div><span className="skill-kicker">ROLE PREPARATION</span><h2>Alignment</h2>
          <p>See Which Of Your Skills Match Those Listed In A Saved Job Description</p>
        </div>
      </div>

      <form onSubmit={compare} onChange={() => {
        setResult(null);
        setMessage("");
      }}>
        <label>
          Application
          <select value={selected}
            onChange={e => setSelected(e.target.value)} required>
            <option value="">Select an application</option>
            {applications.map(app => (
              <option key={app._id} value={app._id}>
                {app.company} — {app.role}
              </option>
            ))}
          </select>
        </label>

        <label>
          Your Skills
          <input value={skills} onChange={e => setSkills(e.target.value)}
            placeholder="For Example: JavaScript, React, Git" required />
        </label>

        <button>Compare Skills</button>
      </form>

      {message && <p role="status">{message}</p>}

      {result && (
        <div className="skill-analysis-result">
          <div className="skill-match-score">
            <div><span>SKILL MATCH</span><strong>{result.score}%</strong></div>
            <div className="skill-match-track" role="progressbar" aria-label="Skill match" aria-valuemin="0" aria-valuemax="100" aria-valuenow={result.score}>
              <span style={{ width: `${result.score}%` }} />
            </div>
            <small>{result.matched.length} Of {result.required.length} Recognized Skills Match</small>
          </div>
          <div className="skill-results">
            <div><h3>Skills Found In Both</h3><p>{result.matched.join(", ") || "None Yet"}</p></div>
            <div><h3>Skills To Develop</h3><p>{result.missing.join(", ") || "No Gaps Found"}</p></div>
          </div>
          {result.missing.length > 0 && <button className="skill-save-notes" type="button" onClick={saveMissingSkills} disabled={saving}>
            {saving ? "Saving…" : "Save Skill Gaps To Application Notes"}
          </button>}
          {message && <p className="skill-save-message" role="status">{message}</p>}
        </div>
      )}
    </section>
  );
}
