import { useEffect, useState } from "react";
import "./Resumes.css";

async function request(path = "", options = {}) {
  const token = sessionStorage.getItem("hirevia_token");

  if (!token) throw new Error("Please sign in again.");

  const response = await fetch("/api/resumes" + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token
    }
  });

  const data = await response.json();

  if (response.status === 401) {
    throw new Error("Session expired. Please sign in again.");
  }

  if (!response.ok) {
    throw new Error(data.message || "Resume request failed.");
  }

  return data;
}

export default function Resumes() {
  const [resumes, setResumes] = useState([]);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    request()
      .then(data => {
        if (active) setResumes(data.resumes);
      })
      .catch(err => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, []);

  function createNew() {
    setEditing(null);
    setTitle("");
    setContent("");
    setError("");
    setShowForm(true);
  }

  function edit(resume) {
    setEditing(resume._id);
    setTitle(resume.title);
    setContent(resume.content);
    setError("");
    setShowForm(true);
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const data = await request(editing ? "/" + editing : "", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(editing
          ? { content }
          : { title, content })
      });

      setResumes(current => editing
        ? current.map(r => r._id === editing ? data.resume : r)
        : [data.resume, ...current]);

      setShowForm(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(resume) {
    if (!window.confirm("Delete this resume version permanently?")) return;

    setSaving(true);
    setError("");

    try {
      await request("/" + resume._id, { method: "DELETE" });
      setResumes(current => current.filter(r => r._id !== resume._id));
      if (editing === resume._id) setShowForm(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="resumes-panel">
      <div className="resumes-heading">
        <div>
          <h2>Resume versions</h2>
          <p>Manage resume text for different job applications.</p>
        </div>
        <button onClick={createNew}>+ New resume</button>
      </div>

      {error && <p role="alert" className="dash-error">{error}</p>}
      {loading && <p>Loading resumes...</p>}

      {!loading && resumes.length === 0 && !showForm && (
        <p>No resume versions yet. Create your first one.</p>
      )}

      {showForm && (
        <form className="resume-form" onSubmit={save}>
          <label>
            Version title
            <input value={title}
              onChange={e => setTitle(e.target.value)}
              disabled={Boolean(editing)}
              maxLength={120} required />
          </label>

          <label>
            Resume content
            <textarea value={content}
              onChange={e => setContent(e.target.value)}
              rows={12} maxLength={30000} required />
          </label>

          <div className="resume-actions">
            <button disabled={saving}>Save resume</button>
            <button type="button" disabled={saving}
              onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      {resumes.map(resume => (
        <article className="resume-row" key={resume._id}>
          <div>
            <h3>{resume.title}</h3>
            <small>Updated {new Date(resume.updatedAt).toLocaleDateString()}</small>
          </div>
          <div className="resume-actions">
            <button disabled={saving} onClick={() => edit(resume)}>Edit</button>
            <button className="delete-button" disabled={saving}
              onClick={() => remove(resume)}>Delete</button>
          </div>
        </article>
      ))}
    </section>
  );
}
