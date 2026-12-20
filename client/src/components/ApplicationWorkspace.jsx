import ApplicationPipeline from "./ApplicationPipeline";
import FollowUpActions from "./FollowUpActions";
import { useState, useEffect } from "react";
import "./ApplicationWorkspace.css";

const statuses = ["Saved", "Applied", "Interview", "Offer", "Rejected"];

function exportCSV(items) {
  const rows = [
    ["Company", "Role", "Status", "Resume", "Interview", "Follow-up"],
    ...items.map(a => [
      a.company, a.role, a.status, a.resumeVersion,
      a.interviewAt, a.followUpAt
    ])
  ];

  function escapeCell(value) {
    let text = String(value ?? "");

    // Prevent spreadsheet formula interpretation.
    if (/^[\s]*[=+\-@]/.test(text) || /^[\t\r\n]/.test(text)) {
      text = "'" + text;
    }

    return '"' + text.replace(/"/g, '""') + '"';
  }

  const csv = rows.map(row => row.map(escapeCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" })
  );

  const link = document.createElement("a");
  link.href = url;
  link.download = "hirevia-applications.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function ApplicationWorkspace({
  applications, loading, error, onEdit, onStatusChange, onReminderChange, initialStatusFilter = "All",
  initialAddedWeek = null, onClearAddedWeek
}) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState("list");
  const [filter, setFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("All");
  const [sort, setSort] = useState("Newest");
  const [pending, setPending] = useState("");
  const [notice, setNotice] = useState("");
  const [followNotice, setFollowNotice] = useState("");
  const [showAllCompleted, setShowAllCompleted] = useState(false);
  const [addedWeek, setAddedWeek] = useState(initialAddedWeek);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setFilter(initialStatusFilter);
    setDateFilter("All");
  }, [initialStatusFilter]);

  useEffect(() => {
    setAddedWeek(initialAddedWeek);
  }, [initialAddedWeek]);

  const term = query.trim().toLowerCase();

  const stageCounts = Object.fromEntries(statuses.map(status => [
    status, applications.filter(item => item.status === status).length
  ]));
  const soon = now + 7 * 86400000;

  const visible = applications.filter(item => {
    const matchesText = [item.company, item.role, item.resumeVersion]
      .some(value => (value || "").toLowerCase().includes(term));
    const matchesStatus = filter === "All" || item.status === filter;
    const interviewTime = item.interviewAt ? new Date(item.interviewAt).getTime() : NaN;
    const followTime = item.followUpAt ? new Date(item.followUpAt).getTime() : NaN;
    const matchesDate = dateFilter === "All" ||
      (dateFilter === "Interviews" && Number.isFinite(interviewTime) && interviewTime >= now) ||
      (dateFilter === "Follow-Ups" && !item.followUpCompletedAt && Number.isFinite(followTime) && followTime <= soon);
    const createdTime = new Date(item.createdAt || item.appliedAt || 0).getTime();
    const matchesAddedWeek = !addedWeek || (Number.isFinite(createdTime) && createdTime >= new Date(addedWeek.start).getTime() && createdTime < new Date(addedWeek.end).getTime());
    return matchesText && matchesStatus && matchesDate && matchesAddedWeek;
  }).sort((a, b) => {
    if (sort === "Company") {
      return a.company.localeCompare(b.company);
    }

    const difference = new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    return sort === "Oldest" ? -difference : difference;
  });


  const reminders = applications
    .filter(a =>
      a.followUpAt &&
      !a.followUpCompletedAt &&
      !["Offer", "Rejected"].includes(a.status) &&
      new Date(a.followUpAt).getTime() <= now + 7 * 86400000
    )
    .sort((a, b) => new Date(a.followUpAt) - new Date(b.followUpAt));
  const completedReminders = applications
    .filter(item => item.followUpAt && item.followUpCompletedAt)
    .sort((a, b) => new Date(b.followUpCompletedAt) - new Date(a.followUpCompletedAt));
  const visibleCompletedReminders = showAllCompleted ? completedReminders : completedReminders.slice(0, 4);

  async function changeStatus(item, status) {
    setPending(item._id);
    setNotice("");

    try {
      await onStatusChange(item._id, status);
      setNotice("Status updated for " + item.company + ".");
    } catch (err) {
      setNotice(err.message);
    } finally {
      setPending("");
    }
  }

  async function reopenFollowUp(item) {
    setPending(item._id);
    setFollowNotice("");
    try {
      await onReminderChange(item._id, { followUpCompletedAt: null });
      setFollowNotice("Follow-up reopened for " + item.company + ".");
    } catch (err) {
      setFollowNotice(err.message);
    } finally {
      setPending("");
    }
  }

  return (
    <div className="workspace-tools">
      <section className="workspace-reminders">
        <h2>Reminders</h2>
        {reminders.length === 0 ? (
          <p>No Follow-Ups Need Your Attention This Week</p>
        ) : reminders.map(item => (
          <FollowUpActions
  key={item._id}
  item={item}
  now={now}
  onEdit={onEdit}
  onUpdate={onReminderChange}
/>
        ))}
        {completedReminders.length > 0 && <section className="completed-followups" aria-labelledby="completed-followups-title">
          <div className="completed-followups-heading"><h3 id="completed-followups-title">Recently Completed</h3>
            <div><span>{completedReminders.length}</span>{completedReminders.length > 4 && <button type="button" onClick={() => setShowAllCompleted(value => !value)}>
              {showAllCompleted ? "Show Less" : `Show All ${completedReminders.length}`}
            </button>}</div>
          </div>
          {visibleCompletedReminders.map(item => <div className="completed-followup-row" key={item._id}>
            <span className="completed-followup-check" aria-hidden="true">✓</span>
            <span className="completed-followup-copy"><strong>{item.company}</strong><small>{item.role} · Completed {new Date(item.followUpCompletedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</small></span>
            <button type="button" disabled={pending === item._id} onClick={() => reopenFollowUp(item)}>{pending === item._id ? "Saving…" : "Reopen"}</button>
          </div>)}
        </section>}
        {followNotice && <p className="followup-notice" role="status">{followNotice}</p>}
      </section>

      <section className="applications-panel">
        <div className="workspace-heading">
          <h2>Applications</h2>
          <button disabled={!visible.length} onClick={() => exportCSV(visible)}>
            Export CSV
          </button>
        </div>

        {view === "list" && <div className="application-stage-summary" aria-label="Filter applications by status">
          <button type="button" className={filter === "All" ? "active" : ""} aria-pressed={filter === "All"} onClick={() => setFilter("All")}>
            <i className="stage-dot all" aria-hidden="true" /><span>All Roles</span><strong>{applications.length}</strong>
          </button>
          {statuses.map(status => <button type="button" key={status} className={`${filter === status ? "active " : ""}stage-${status.toLowerCase()}`}
            aria-pressed={filter === status} onClick={() => setFilter(filter === status ? "All" : status)}>
            <i className="stage-dot" aria-hidden="true" /><span>{status}</span><strong>{stageCounts[status]}</strong>
          </button>)}
        </div>}

        <div className="application-date-filters" role="group" aria-label="Filter by scheduled date">
          {["All", "Interviews", "Follow-Ups"].map(option => <button type="button" key={option}
            aria-pressed={dateFilter === option} onClick={() => setDateFilter(option)}>
            {option}{option === "Interviews" ? ` · ${applications.filter(item => item.interviewAt && new Date(item.interviewAt).getTime() >= now).length}` : ""}
            {option === "Follow-Ups" ? ` · ${applications.filter(item => item.followUpAt && !item.followUpCompletedAt && new Date(item.followUpAt).getTime() <= soon).length}` : ""}
          </button>)}
        </div>

        <div className="workspace-view-toggle" role="group" aria-label="Application view">
          {["list", "board"].map(option => (
            <button type="button" key={option} aria-pressed={view === option}
              onClick={() => setView(option)}>
              {option === "list" ? "List" : "Board"}
            </button>
          ))}
        </div>
        {addedWeek && <div className="application-week-filter" role="status">
          <span>Added Week Of {new Date(addedWeek.start).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
          <button type="button" onClick={onClearAddedWeek}>Clear Week Filter</button>
        </div>}
        <div className="workspace-filters">
          <label>
            Search
            <input value={query} onChange={e => setQuery(e.target.value)}
              placeholder="Company, role or resume" />
          </label>

          <label>
            Status
            <select value={filter} onChange={e => setFilter(e.target.value)}>
              {["All", ...statuses].map(s => <option key={s}>{s}</option>)}
            </select>
          </label>

          <label>
            Sort by
            <select value={sort} onChange={e => setSort(e.target.value)}>
              {["Newest", "Oldest", "Company"].map(s => <option key={s}>{s}</option>)}
            </select>
          </label>
        </div>

        <p>{visible.length} Of {applications.length} Applications</p>
        {notice && <p role="status">{notice}</p>}
        {error && <p role="alert" className="dash-error">{error}</p>}
        {loading && <p>Loading applications...</p>}
        {!loading && !visible.length && <p>No Applications Match These Filters</p>}

        {view === "board" ? (
          <ApplicationPipeline applications={visible} pending={pending}
            onEdit={onEdit} onStatusChange={changeStatus} />
        ) : visible.map(item => (
          <article className="application-row" key={item._id}>
            <div>
              <h3>{item.company}</h3>
              <p>{item.role}</p>
            </div>

            <select aria-label={"Status for " + item.company}
              value={item.status} disabled={Boolean(pending)}
              onChange={e => changeStatus(item, e.target.value)}>
              {statuses.map(s => <option key={s}>{s}</option>)}
            </select>

            <button onClick={() => onEdit(item)}>Edit</button>
          </article>
        ))}
      </section>
    </div>
  );
}
