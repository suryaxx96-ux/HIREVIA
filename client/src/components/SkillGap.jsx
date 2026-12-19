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

export default function SkillGap({ applications }) {
  const [selected, setSelected] = useState("");
  const [skills, setSkills] = useState("");
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");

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

    setResult({
      matched: required.filter(skill => owned.includes(skill.toLowerCase())),
      missing: required.filter(skill => !owned.includes(skill.toLowerCase()))
    });
  }

  return (
    <section className="skill-panel">
      <h2>Skill-gap comparison</h2>
      <p>Compare your skills with a saved job description.</p>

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
          Your skills, separated by commas
          <input value={skills} onChange={e => setSkills(e.target.value)}
            placeholder="JavaScript, React, Git" required />
        </label>

        <button>Compare skills</button>
      </form>

      {message && <p role="status">{message}</p>}

      {result && (
        <div className="skill-results">
          <div>
            <h3>Matched skills</h3>
            <p>{result.matched.join(", ") || "None"}</p>
          </div>
          <div>
            <h3>Skills to develop</h3>
            <p>{result.missing.join(", ") || "None detected"}</p>
          </div>
        </div>
      )}
    </section>
  );
}
