import GoogleSignIn from "./GoogleSignIn";
import ApplicationWorkspace from "./ApplicationWorkspace";
import Resumes from "./Resumes";
import SkillGap from "./SkillGap";
import Analytics from "./Analytics";
import Schedule from "./Schedule";
import SecuritySettings from "./SecuritySettings";
import { useEffect, useState, useRef } from "react";
import "./Dashboard.css";

const emptyForm = {
  company: "",
  role: "",
  status: "Saved",
  notes: "",
  interviewAt: "",
  followUpAt: "",
  resumeVersion: "",
  jobDescription: ""
};

const statuses = ["Saved", "Applied", "Interview", "Offer", "Rejected"];

export default function Dashboard({ user, onLogout, onGoogleLinked }) {
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [dashboardNow, setDashboardNow] = useState(() => Date.now());
  const [saving, setSaving] = useState(false);

  const [resumeOptions, setResumeOptions] = useState([]);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [resumeError, setResumeError] = useState("");
  const [page, setPage] = useState("Home");
  const [analyticsStatus, setAnalyticsStatus] = useState("All");
  const [analyticsWeek, setAnalyticsWeek] = useState(null);
  const previousPageRef = useRef("Home");
  const dialogRef = useRef(null);

  useEffect(() => {
    if (previousPageRef.current === page) return;
    previousPageRef.current = page;
    document.getElementById("dashboard-workspace")?.focus({ preventScroll: true });
  }, [page]);

  useEffect(() => {
    if (!showForm) return;

    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;

    dialog.showModal();

    return () => {
      if (dialog.open) dialog.close();
      if (previousFocus instanceof HTMLElement) previousFocus.focus();
    };
  }, [showForm]);

  async function request(path = "", options = {}) {
    const token = sessionStorage.getItem("hirevia_token");

    if (!token) throw new Error("Please sign in again.");

    const response = await fetch("/api/applications" + path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + token
      }
    });

    if (response.status === 401) {
      throw new Error("Session expired. Sign out and sign in again.");
    }

    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Request failed");
    return data;
  }

  useEffect(() => {
    const timer = window.setInterval(() => setDashboardNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    request()
      .then(data => {
        if (active) setApplications(data.applications);
      })
      .catch(err => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!showForm) return;

    const controller = new AbortController();

    async function loadResumes() {
      try {
        const token = sessionStorage.getItem("hirevia_token");
        if (!token) throw new Error("Please sign in again.");

        const response = await fetch("/api/resumes", {
          headers: { Authorization: "Bearer " + token },
          signal: controller.signal
        });

        if (!response.ok) {
          throw new Error("Could not load saved resumes.");
        }

        const data = await response.json();
        setResumeOptions(data.resumes);
      } catch (error) {
        if (error.name !== "AbortError") {
          setResumeOptions([]);
          setResumeError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) setResumeLoading(false);
      }
    }

    loadResumes();
    return () => controller.abort();
  }, [showForm]);
  async function importApplications(rows) {
    const data = await request("/import", {
      method: "POST",
      body: JSON.stringify(rows)
    });
    setApplications(current => [...data.applications, ...current]);
    return data.imported;
  }

  async function quickStatusUpdate(id, status) {
    const data = await request("/" + id, {
      method: "PATCH",
      body: JSON.stringify({ status })
    });

    setApplications(current =>
      current.map(item => item._id === id ? data.application : item)
    );
  }
  async function updateFollowUp(id, changes) {
    const data = await request("/" + id, {
      method: "PATCH",
      body: JSON.stringify(changes)
    });

    setApplications(current =>
      current.map(item => item._id === id ? data.application : item)
    );
  }
  async function updateApplicationNotes(id, notes) {
    const data = await request("/" + id, {
      method: "PATCH",
      body: JSON.stringify({ notes })
    });
    setApplications(current =>
      current.map(item => item._id === id ? data.application : item)
    );
    return data.application;
  }
  function addNew() {
    setEditing(null);
    setForm({ ...emptyForm });
    setError("");
    setResumeLoading(true);
    setResumeError("");
    setShowForm(true);
  }

  function edit(item) {
    setEditing(item._id);
    setForm({
      company: item.company || "",
      role: item.role || "",
      status: item.status || "Saved",
      notes: item.notes || "",
      interviewAt: item.interviewAt ? toLocal(item.interviewAt) : "",
      followUpAt: item.followUpAt ? toLocal(item.followUpAt) : "",
      resumeVersion: item.resumeVersion || "",
      jobDescription: item.jobDescription || ""
    });
    setError("");
    setResumeLoading(true);
    setResumeError("");
    setShowForm(true);
  }

  function toLocal(value) {
    const date = new Date(value);
    return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
      .toISOString().slice(0, 16);
  }

  async function save(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    const body = {
      ...form,
      interviewAt: form.interviewAt ? new Date(form.interviewAt).toISOString() : null,
      followUpAt: form.followUpAt ? new Date(form.followUpAt).toISOString() : null,
      followUpCompletedAt: editing && (applications.find(item => item._id === editing)?.followUpAt
        ? toLocal(applications.find(item => item._id === editing).followUpAt) === form.followUpAt
        : !form.followUpAt)
        ? applications.find(item => item._id === editing)?.followUpCompletedAt || null
        : null
    };

    try {
      const data = await request(editing ? "/" + editing : "", {
        method: editing ? "PATCH" : "POST",
        body: JSON.stringify(body)
      });

      setApplications(current => editing
        ? current.map(item => item._id === editing ? data.application : item)
        : [data.application, ...current]);
      setShowForm(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function remove(id) {
    if (!window.confirm("Delete this application permanently?")) return;

    setError("");
    try {
      await request("/" + id, { method: "DELETE" });
      setApplications(current => current.filter(item => item._id !== id));
      setShowForm(false);
    } catch (err) {
      setError(err.message);
    }
  }

  const metrics = [
    ["Total Applications", applications.length],
    ["In Interview", applications.filter(a => a.status === "Interview").length],
    ["Offers", applications.filter(a => a.status === "Offer").length],
    ["Applied", applications.filter(a => a.status === "Applied").length]
  ];

  const reminderCutoff = dashboardNow + 7 * 86400000;
  const dueFollowUpCount = applications.filter(item =>
    item.followUpAt && !item.followUpCompletedAt && !["Offer", "Rejected"].includes(item.status) &&
    Number.isFinite(new Date(item.followUpAt).getTime()) && new Date(item.followUpAt).getTime() <= reminderCutoff
  ).length;

  const recentApplications = [...applications].sort((a, b) =>
    new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0)
  ).slice(0, 4);

  const nextHomeAction = applications.flatMap(item => {
    const actions = [];
    const interviewDate = new Date(item.interviewAt || 0);
    if (item.interviewAt && Number.isFinite(interviewDate.getTime()) && interviewDate.getTime() >= dashboardNow) {
      actions.push({ type: "Interview", date: interviewDate, item });
    }
    const followUpDate = new Date(item.followUpAt || 0);
    if (item.followUpAt && !item.followUpCompletedAt && !["Offer", "Rejected"].includes(item.status) && Number.isFinite(followUpDate.getTime())) {
      actions.push({ type: "Follow-Up", date: followUpDate, item });
    }
    return actions;
  }).sort((a, b) => a.date - b.date)[0] || null;

  const editedApplication = editing ? applications.find(item => item._id === editing) : null;
  const statusTimeline = editedApplication
    ? (editedApplication.statusHistory?.length
      ? [...editedApplication.statusHistory].sort((a, b) => new Date(a.changedAt) - new Date(b.changedAt))
      : [{ status: editedApplication.status || "Saved", changedAt: editedApplication.createdAt }])
    : [];

  const navItems = [
    ["Home", "⌂"], ["Applications", "▣"], ["Analytics", "◔"],
    ["Skill Gap", "✧"], ["Resumes", "▤"], ["Security", "⚙"]
  ];



  return (
    <main className="dashboard">
      <aside className="dash-sidebar">
        <a className="dash-sidebar-brand" href="/" aria-label="HIREVIA home">
          <img src="/hirevia-favicon.svg" alt="" /><span>HIREVIA</span>
        </a>
        <nav className="dash-sidebar-nav" aria-label="Dashboard sections">
          {navItems.map(([item, icon]) => (
            <button key={item} type="button" aria-current={page === item ? "page" : undefined}
              aria-label={item === "Applications" && dueFollowUpCount ? `Applications, ${dueFollowUpCount} Follow-Ups Need Attention` : item}
              className={page === item ? "selected" : ""} onClick={() => { setPage(item); setAnalyticsStatus("All"); setAnalyticsWeek(null); }}
              aria-controls="dashboard-workspace">
              <span className="dash-nav-icon" aria-hidden="true">{icon}</span><span>{item}</span>
              {item === "Applications" && dueFollowUpCount > 0 && <span className="dash-nav-reminder-count" aria-label={`${dueFollowUpCount} Follow-Ups Need Attention`}>{dueFollowUpCount > 99 ? "99+" : dueFollowUpCount}</span>}
            </button>
          ))}
        </nav>
        <div className="dash-sidebar-footer"><span>YOUR PERSONAL WORKSPACE</span><p>Keep your next step in view</p></div>
      </aside>

      <div className="dash-main">
      <header className="dash-header">
        <div className="dash-header-context"><span>YOUR WORKSPACE</span><strong>{user.name}</strong></div>
        <div className="dash-account-actions">
          {!user.googleConnected && <GoogleSignIn purpose="link" hideWhenUnavailable
            onSuccess={data => onGoogleLinked(data.user)} />}
          <button onClick={onLogout}>Sign Out</button>
        </div>
      </header>

      <section id="dashboard-workspace" className="dash-content" tabIndex={-1}
        aria-label={`${page} Workspace`}>
        {page === "Home" && <>
          <div className="dash-title">
            <div>
              <span className="dash-kicker">YOUR JOB SEARCH, IN ONE PLACE</span>
              <h1>Your Career Dashboard</h1>
              <p>Welcome Back, {user.name}. Here’s A Snapshot Of Your Job Search</p>
            </div>
            <button onClick={addNew}>+ Add Application</button>
          </div>
          <div className="metric-grid">
            {metrics.map(([label, value]) => (
              <article className="metric-card" key={label}>
                <span>{label}</span>
                <strong>{value}</strong>
              </article>
            ))}
          </div>
        </>}

        {page === "Applications" && <div className="dash-title page-specific-title">
          <div><span className="dash-kicker">YOUR OPPORTUNITIES</span><h1>Applications</h1>
            <p>Track Each Role, Update Its Status, And Keep Important Dates Close</p></div>
          <button onClick={addNew}>+ Add Application</button>
        </div>}

        {page === "Home" && (
          <>
          {nextHomeAction && <section className="dash-next-up" aria-label="Next Up">
            <span className="dash-next-up-icon" aria-hidden="true">{nextHomeAction.type === "Interview" ? "◷" : "↗"}</span>
            <div className="dash-next-up-copy">
              <span className="dash-kicker">NEXT UP · {nextHomeAction.type}</span>
              <strong>{nextHomeAction.item.company}{nextHomeAction.item.role ? ` · ${nextHomeAction.item.role}` : ""}</strong>
              <small>{nextHomeAction.type === "Follow-Up" && nextHomeAction.date.getTime() < dashboardNow ? "Follow-Up Is Due" : nextHomeAction.date.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</small>
            </div>
            <button type="button" onClick={() => edit(nextHomeAction.item)}>Review Application →</button>
          </section>}
          <div className="dash-home-overview">
            <Schedule applications={applications} onEdit={edit} onReminderChange={updateFollowUp} />
            <section className="dash-getting-started">
              <div className="dash-getting-heading">
                <div><span className="dash-kicker">LATEST UPDATES</span><h2>Recent Applications</h2></div>
                <button type="button" onClick={() => setPage("Applications")}>View Applications</button>
              </div>
              <p>Pick Up Where You Left Off. Your Most Recently Updated Roles Are Here</p>
              <div className="dash-recent-applications">
                {applications.length === 0 ? (
                  <div className="dash-empty-state">
                    <span aria-hidden="true">✦</span>
                    <strong>No Applications Yet</strong>
                    <p>Your recent roles will appear here after you add an application</p>
                  </div>
                ) : recentApplications.map(item => (
                  <button className="dash-recent-row" key={item._id} type="button" onClick={() => edit(item)}>
                    <span className="dash-company-mark" aria-hidden="true">{(item.company || "H").trim().charAt(0).toUpperCase()}</span>
                    <span className="dash-recent-copy"><strong>{item.company}</strong><small>{item.role}</small></span>
                    <span className={`dash-recent-status status-${(item.status || "saved").toLowerCase()}`}>{item.status}</span>
                    <time className="dash-recent-time" dateTime={item.updatedAt || item.createdAt}>{item.updatedAt || item.createdAt ? new Date(item.updatedAt || item.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "Recently"}</time>
                  </button>
                ))}
              </div>
            </section>
          </div>
          </>
        )}
        {page === "Analytics" && <Analytics applications={applications} onAddApplication={addNew} onSelectStatus={status => {
          setAnalyticsStatus(status);
          setAnalyticsWeek(null);
          setPage("Applications");
        }} onSelectWeek={week => {
          setAnalyticsStatus("All");
          setAnalyticsWeek(week);
          setPage("Applications");
        }} />}
        {page === "Skill Gap" && <SkillGap applications={applications} onSaveNotes={updateApplicationNotes} />}
        {page === "Resumes" && <Resumes applications={applications} />}
        {page === "Security" && <SecuritySettings onLogout={onLogout} />}
        {page === "Applications" && <ApplicationWorkspace
          applications={applications} loading={loading} error={error} initialStatusFilter={analyticsStatus}
          initialAddedWeek={analyticsWeek} onClearAddedWeek={() => setAnalyticsWeek(null)}
          onImportApplications={importApplications}
          onEdit={edit} onStatusChange={quickStatusUpdate} onReminderChange={updateFollowUp}
        />}
      </section>

      {showForm && (
        <dialog ref={dialogRef} className="dash-dialog" aria-label="Application details" onCancel={e => { e.preventDefault(); setShowForm(false); }}>
            <h2>{editing ? "Edit application" : "Add application"}</h2>
            <form onSubmit={save}>
              {[
                ["company", "Company", "text"],
                ["role", "Job role", "text"],

                ["interviewAt", "Interview date", "datetime-local"],
                ["followUpAt", "Follow-up date", "datetime-local"]
              ].map(([key, label, type]) => (
                <label key={key}>
                  {label}
                  <input type={type} required={key === "company" || key === "role"}
                    value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} />
                </label>
              ))}

              <label>
                Resume version
                <select
                  value={form.resumeVersion}
                  disabled={resumeLoading}
                  onChange={e => setForm({ ...form, resumeVersion: e.target.value })}
                >
                  <option value="">
                    {resumeLoading ? "Loading resumes..." : "Select a resume"}
                  </option>

                  {form.resumeVersion &&
                    !resumeOptions.some(r => r.title === form.resumeVersion) && (
                      <option value={form.resumeVersion}>
                        {form.resumeVersion} (existing value)
                      </option>
                  )}

                  {resumeOptions.map(resume => (
                    <option key={resume._id} value={resume.title}>
                      {resume.title}
                    </option>
                  ))}
                </select>
              </label>
              {resumeError && <p role="alert">{resumeError}</p>}

              {editing && applications.find(item => item._id === editing)?.followUpCompletedAt && <p className="followup-completed-note" role="status">
                Follow-Up Marked Done On {new Date(applications.find(item => item._id === editing).followUpCompletedAt).toLocaleDateString()}
                <button type="button" onClick={async () => {
                  try {
                    const data = await request("/" + editing, { method: "PATCH", body: JSON.stringify({ followUpCompletedAt: null }) });
                    setApplications(current => current.map(item => item._id === editing ? data.application : item));
                  } catch (err) { setError(err.message); }
                }}>Reopen Follow-Up</button>
              </p>}

              <label>Status
                <select value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                  {statuses.map(s => <option key={s}>{s}</option>)}
                </select>
              </label>

              {editing && <section className="application-status-history" aria-label="Application status history">
                <div><h3>Application Progress</h3><span>{statusTimeline.length} {statusTimeline.length === 1 ? "Stage" : "Stages"}</span></div>
                <ol>{statusTimeline.map((entry, index) => <li className={index === statusTimeline.length - 1 ? "current" : ""} key={`${entry.status}-${entry.changedAt || index}`}>
                  <span aria-hidden="true" />
                  <div><strong>{entry.status}</strong><small>{entry.changedAt ? new Date(entry.changedAt).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : "Date Not Recorded"}</small></div>
                </li>)}</ol>
              </section>}

              {["jobDescription", "notes"].map(key => (
                <label key={key}>
                  {key === "notes" ? "Interview notes" : "Job description"}
                  <textarea value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} />
                </label>
              ))}

              {error && <p role="alert" className="dash-error">{error}</p>}
              <div className="dialog-actions">
                <button disabled={saving}>{saving ? "Saving..." : "Save"}</button>
                <button type="button" onClick={() => setShowForm(false)}>Cancel</button>
                {editing && <button type="button" className="delete-button" onClick={() => remove(editing)}>Delete</button>}
              </div>
            </form>
        </dialog>
      )}
      </div>
    </main>
  );
}
