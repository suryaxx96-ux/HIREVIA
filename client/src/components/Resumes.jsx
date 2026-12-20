import { useEffect, useState } from "react";
import "./Resumes.css";

const categories = ["Resume", "CV", "Cover Letter", "Portfolio", "Other"];
const starterContent = "Professional Summary\n\nExperience\n\nEducation\n\nSkills\n\nProjects And Certifications";
const supportedTypes = new Set(["application/pdf", "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "text/plain"]);

async function request(path = "", options = {}) {
  const token = sessionStorage.getItem("hirevia_token");
  if (!token) throw new Error("Please sign in again.");
  const response = await fetch("/api/resumes" + path, {
    ...options,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token }
  });
  const data = await response.json();
  if (response.status === 401) throw new Error("Session expired. Please sign in again.");
  if (!response.ok) throw new Error(data.message || "Resume request failed.");
  return data;
}

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Could Not Read This File. Try Another Document"));
    reader.readAsDataURL(file);
  });
}

export default function Resumes({ applications = [] }) {
  const [resumes, setResumes] = useState([]);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Resume");
  const [content, setContent] = useState("");
  const [attachment, setAttachment] = useState(null);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  useEffect(() => {
    let active = true;
    request().then(data => { if (active) setResumes(data.resumes); })
      .catch(err => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function createNew() {
    setEditing(null); setTitle(""); setCategory("Resume"); setContent(starterContent);
    setAttachment(null); setError(""); setShowForm(true);
  }

  function edit(resume) {
    setEditing(resume._id); setTitle(resume.title); setCategory(resume.category || "Resume");
    setContent(resume.content || ""); setAttachment(resume.fileData ? {
      fileName: resume.fileName, fileType: resume.fileType, fileData: resume.fileData
    } : null);
    setError(""); setShowForm(true);
  }

  async function chooseFile(file) {
    setError("");
    if (!file) { setAttachment(null); return; }
    const extension = file.name.split(".").pop().toLowerCase();
    const allowed = ["pdf", "doc", "docx", "txt"].includes(extension);
    if (!allowed || (file.type && !supportedTypes.has(file.type))) {
      setError("Choose A PDF, Word, Or Text Document"); return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Choose A Document Smaller Than 5 MB"); return;
    }
    try {
      setAttachment({ fileName: file.name, fileType: file.type || "application/octet-stream", fileData: await readFile(file) });
    } catch (err) { setError(err.message); }
  }

  async function save(event) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      const payload = { title, category, content, ...(attachment || { fileName: "", fileType: "", fileData: "" }) };
      const data = await request(editing ? "/" + editing : "", {
        method: editing ? "PATCH" : "POST", body: JSON.stringify(payload)
      });
      setResumes(current => editing
        ? current.map(item => item._id === editing ? data.resume : item)
        : [data.resume, ...current]);
      setShowForm(false);
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }

  async function remove(resume) {
    if (!window.confirm("Delete This Document Permanently?")) return;
    setSaving(true); setError("");
    try {
      await request("/" + resume._id, { method: "DELETE" });
      setResumes(current => current.filter(item => item._id !== resume._id));
      if (editing === resume._id) setShowForm(false);
    } catch (err) { setError(err.message); }
    finally { setSaving(false); }
  }

  const visibleResumes = resumes.filter(resume =>
    categoryFilter === "All" || (resume.category || "Resume") === categoryFilter
  );
  const linkedApplications = title => applications.filter(application => application.resumeVersion === title);

  return (
    <section className="resumes-panel">
      <div className="resumes-heading">
        <div><span className="resume-kicker">YOUR DOCUMENT LIBRARY</span><h2>Resumes And Documents</h2>
          <p>Keep A Tailored Copy Ready For Each Opportunity</p></div>
        <button onClick={createNew}>+ Add Document</button>
      </div>

      {error && <p role="alert" className="dash-error">{error}</p>}
      {loading && <p>Loading Your Documents…</p>}
      {!loading && resumes.length === 0 && !showForm && (
        <div className="resume-empty"><span aria-hidden="true">▤</span><strong>Your Library Is Ready</strong>
          <p>Add A Resume, CV, Cover Letter, Or Portfolio To Keep It Close While You Apply</p>
          <button type="button" onClick={createNew}>Add Your First Document</button></div>
      )}

      {!loading && resumes.length > 0 && <div className="resume-category-filters" role="group" aria-label="Filter documents by category">
        {["All", ...categories].map(value => <button type="button" key={value}
          aria-pressed={categoryFilter === value} onClick={() => setCategoryFilter(value)}>
          {value}<span>{value === "All" ? resumes.length : resumes.filter(resume => (resume.category || "Resume") === value).length}</span>
        </button>)}
      </div>}

      {showForm && <form className="resume-form" onSubmit={save}>
        <div className="resume-form-grid">
          <label>Document Name
            <input value={title} onChange={event => setTitle(event.target.value)} maxLength={120} required placeholder="For Example: Product Designer Resume" />
          </label>
          <label>Category
            <select value={category} onChange={event => setCategory(event.target.value)}>
              {categories.map(value => <option key={value}>{value}</option>)}
            </select>
          </label>
        </div>
        <label className="resume-upload">Upload A Document
          <input type="file" accept=".pdf,.doc,.docx,.txt,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain"
            onChange={event => chooseFile(event.target.files?.[0])} />
          <span>PDF, Word, Or Text · Up To 5 MB · The Original File Will Be Kept For Download</span>
        </label>
        {attachment && <div className="resume-file-chip"><span>▤</span><strong>{attachment.fileName}</strong>
          <button type="button" onClick={() => setAttachment(null)} aria-label="Remove uploaded document">Remove</button></div>}
        <label>Editable Text
          <span className="resume-form-hint">Paste Or Write Your Resume Here. You Can Edit These Suggested Headings Freely</span>
          <textarea value={content} onChange={event => setContent(event.target.value)} rows={8} maxLength={30000}
            placeholder="Add A Summary, Experience, Education, Or Skills" />
        </label>
        <div className="resume-actions">
          <button disabled={saving}>{saving ? "Saving…" : "Save Document"}</button>
          <button type="button" disabled={saving} onClick={() => setShowForm(false)}>Cancel</button>
        </div>
      </form>}

      <div className="resume-list">
        {visibleResumes.map(resume => {
          const linked = linkedApplications(resume.title);
          return <article className="resume-row" key={resume._id}>
          <span className="resume-file-icon" aria-hidden="true">▤</span>
          <div className="resume-row-copy"><div className="resume-row-title"><h3>{resume.title}</h3><span className="resume-category">{resume.category || "Resume"}</span></div>
            <small>Updated {new Date(resume.updatedAt).toLocaleDateString()}{resume.fileName ? ` · ${resume.fileName}` : " · Editable Text"}</small>
            <span className="resume-usage">{linked.length ? `Used For ${linked.length} ${linked.length === 1 ? "Application" : "Applications"}` : "Not Linked To An Application Yet"}</span>
            {linked.length > 0 && <small className="resume-linked-roles">{linked.slice(0, 2).map(application => `${application.company} · ${application.role}`).join("  |  ")}{linked.length > 2 ? `  |  +${linked.length - 2} More` : ""}</small>}
          </div>
          <div className="resume-actions">
            {resume.fileData && <a className="resume-download" href={resume.fileData} download={resume.fileName}>Download</a>}
            <button disabled={saving} onClick={() => edit(resume)}>Edit</button>
            <button className="delete-button" disabled={saving} onClick={() => remove(resume)}>Delete</button>
          </div>
        </article>;
        })}
        {!loading && resumes.length > 0 && visibleResumes.length === 0 && <p className="resume-filter-empty">No Documents In This Category Yet</p>}
      </div>
    </section>
  );
}
