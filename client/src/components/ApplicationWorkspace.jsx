import ApplicationPipeline from "./ApplicationPipeline";
import FollowUpActions from "./FollowUpActions";
import { useState, useEffect, useRef } from "react";
import "./ApplicationWorkspace.css";

const statuses = ["Saved", "Applied", "Interview", "Offer", "Rejected"];

function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (quoted) {
      if (character === "\"" && source[index + 1] === "\"") {
        field += "\"";
        index += 1;
      } else if (character === "\"") {
        quoted = false;
      } else {
        field += character;
      }
    } else if (character === "\"" && field.length === 0) {
      quoted = true;
    } else if (character === ",") {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      if (character === "\r" && source[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some(value => value.trim())) rows.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }
  if (quoted) throw new Error("The CSV file contains an unclosed quoted field.");
  row.push(field);
  if (row.some(value => value.trim())) rows.push(row);
  return rows;
}

function parseApplicationCSV(text) {
  const rows = parseCSV(text);
  if (rows.length < 2) throw new Error("The CSV file has no application rows to import.");
  const headers = rows[0].map(value => value.trim().toLowerCase().replace(/\s+/g, " "));
  const column = (...names) => headers.findIndex(header => names.includes(header));
  const companyColumn = column("company");
  const roleColumn = column("role", "job role");
  if (companyColumn < 0 || roleColumn < 0) throw new Error("The CSV must include Company and Role columns.");
  const statusColumn = column("status");
  const resumeColumn = column("resume", "resume version");
  const interviewColumn = column("interview", "interview date");
  const followUpColumn = column("follow-up", "follow up", "follow-up date", "follow up date");
  const dateValue = (value, label, rowNumber) => {
    if (!value.trim()) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) throw new Error(`Row ${rowNumber}: ${label} is not a valid date.`);
    return date.toISOString();
  };

  const applications = rows.slice(1).map((row, index) => {
    const rowNumber = index + 2;
    const value = position => position < 0 ? "" : (row[position] || "").trim();
    const company = value(companyColumn);
    const role = value(roleColumn);
    if (!company || !role) throw new Error(`Row ${rowNumber}: Company and Role are required.`);
    if (company.length > 120 || role.length > 160) throw new Error(`Row ${rowNumber}: Company or Role is too long.`);
    const rawStatus = value(statusColumn);
    const status = rawStatus ? statuses.find(item => item.toLowerCase() === rawStatus.toLowerCase()) : "Saved";
    if (!status) throw new Error(`Row ${rowNumber}: Status must be Saved, Applied, Interview, Offer, or Rejected.`);
    const resumeVersion = value(resumeColumn);
    if (resumeVersion.length > 120) throw new Error(`Row ${rowNumber}: Resume version is too long.`);
    return {
      company, role, status, resumeVersion,
      interviewAt: dateValue(value(interviewColumn), "Interview date", rowNumber),
      followUpAt: dateValue(value(followUpColumn), "Follow-up date", rowNumber)
    };
  });
  if (applications.length > 100) throw new Error("Import up to 100 applications at a time.");
  return applications;
}

function downloadCSVTemplate() {
  const headers = ["Company", "Role", "Status", "Resume", "Interview", "Follow-up"];
  const content = "\uFEFF" + headers.map(value => `"${value}"`).join(",") + "\r\n";
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "hirevia-application-template.csv";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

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
  initialAddedWeek = null, onClearAddedWeek, onImportApplications
}) {
  const [query, setQuery] = useState("");
  const [view, setView] = useState("list");
  const [filter, setFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("All");
  const [sort, setSort] = useState("Newest");
  const [pending, setPending] = useState("");
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkStatus, setBulkStatus] = useState("Applied");
  const [bulkBusy, setBulkBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [followNotice, setFollowNotice] = useState("");
  const [showAllCompleted, setShowAllCompleted] = useState(false);
  const [addedWeek, setAddedWeek] = useState(initialAddedWeek);
  const [now, setNow] = useState(() => Date.now());
  const fileInputRef = useRef(null);
  const [importRows, setImportRows] = useState(null);
  const [importError, setImportError] = useState("");
  const [importBusy, setImportBusy] = useState(false);
  const [skipDuplicates, setSkipDuplicates] = useState(true);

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
  const applicationKey = item => `${(item.company || "").trim().toLowerCase().replace(/\s+/g, " ")}::${(item.role || "").trim().toLowerCase().replace(/\s+/g, " ")}`;
  const existingApplicationKeys = new Set(applications.map(applicationKey));
  const duplicateImportIndexes = new Set();
  const seenImportKeys = new Set();
  importRows?.forEach((item, index) => {
    const key = applicationKey(item);
    if (existingApplicationKeys.has(key) || seenImportKeys.has(key)) duplicateImportIndexes.add(index);
    seenImportKeys.add(key);
  });
  const rowsToImport = importRows?.filter((_, index) => !skipDuplicates || !duplicateImportIndexes.has(index)) || [];
  const soon = now + 7 * 86400000;
  const dueFollowUpCount = applications.filter(item => {
    const followTime = item.followUpAt ? new Date(item.followUpAt).getTime() : NaN;
    return !item.followUpCompletedAt && !["Offer", "Rejected"].includes(item.status) &&
      Number.isFinite(followTime) && followTime <= soon;
  }).length;

  const visible = applications.filter(item => {
    const matchesText = [item.company, item.role, item.resumeVersion]
      .some(value => (value || "").toLowerCase().includes(term));
    const matchesStatus = filter === "All" || item.status === filter;
    const interviewTime = item.interviewAt ? new Date(item.interviewAt).getTime() : NaN;
    const followTime = item.followUpAt ? new Date(item.followUpAt).getTime() : NaN;
    const matchesDate = dateFilter === "All" ||
      (dateFilter === "Interviews" && Number.isFinite(interviewTime) && interviewTime >= now) ||
      (dateFilter === "Follow-Ups" && !item.followUpCompletedAt && !["Offer", "Rejected"].includes(item.status) && Number.isFinite(followTime) && followTime <= soon);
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


  const selectedVisible = visible.filter(item => selectedIds.has(item._id));
  const allVisibleSelected = visible.length > 0 && selectedVisible.length === visible.length;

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

  async function selectImportFile(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setImportRows(null);
    setSkipDuplicates(true);
    setImportError("");
    if (file.size > 2 * 1024 * 1024) {
      setImportError("Choose a CSV file smaller than 2 MB.");
      return;
    }
    try {
      setImportRows(parseApplicationCSV(await file.text()));
    } catch (err) {
      setImportError(err.message);
    }
  }

  async function confirmImport() {
    if (!rowsToImport.length) return;
    setImportBusy(true);
    setImportError("");
    try {
      const count = await onImportApplications(rowsToImport);
      setImportRows(null);
      setQuery("");
      setFilter("All");
      setDateFilter("All");
      onClearAddedWeek?.();
      setNotice(`${count} ${count === 1 ? "Application" : "Applications"} Imported`);
    } catch (err) {
      setImportError(err.message);
    } finally {
      setImportBusy(false);
    }
  }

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

  function toggleSelection(item) {
    setSelectedIds(current => {
      const next = new Set(current);
      if (next.has(item._id)) next.delete(item._id);
      else next.add(item._id);
      return next;
    });
  }

  function toggleAllVisible() {
    setSelectedIds(current => {
      const next = new Set(current);
      if (allVisibleSelected) visible.forEach(item => next.delete(item._id));
      else visible.forEach(item => next.add(item._id));
      return next;
    });
  }

  async function applyBulkStatus() {
    if (!selectedVisible.length) return;
    const selected = [...selectedVisible];
    setBulkBusy(true);
    setNotice("");
    const results = await Promise.allSettled(selected.map(item => onStatusChange(item._id, bulkStatus)));
    const failedIds = selected.filter((_, index) => results[index].status === "rejected").map(item => item._id);
    const updated = selected.length - failedIds.length;
    setSelectedIds(new Set(failedIds));
    setNotice(failedIds.length
      ? `${updated} Applications Updated. ${failedIds.length} Could Not Be Updated; Select Them And Try Again.`
      : `${updated} ${updated === 1 ? "Application" : "Applications"} Moved To ${bulkStatus}.`);
    setBulkBusy(false);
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
          <div className="workspace-heading-actions">
            <input ref={fileInputRef} type="file" accept=".csv,text/csv" onChange={selectImportFile} hidden />
            <button type="button" onClick={downloadCSVTemplate}>Download Template</button>
            <button type="button" onClick={() => fileInputRef.current?.click()}>Import CSV</button>
            <button type="button" disabled={!visible.length} onClick={() => exportCSV(visible)}>Export CSV</button>
          </div>
        </div>
        {importError && <p className="dash-error" role="alert">{importError}</p>}
        {importRows && <section className="csv-import-preview" aria-label="CSV import preview">
          <div><strong>Ready To Import {rowsToImport.length} {rowsToImport.length === 1 ? "Application" : "Applications"}</strong><small>Each imported row creates a new application. Existing records are not changed.</small></div>
          {duplicateImportIndexes.size > 0 && <label className="csv-import-skip"><input type="checkbox" checked={skipDuplicates} onChange={event => setSkipDuplicates(event.target.checked)} />
            Skip {duplicateImportIndexes.size} Duplicate {duplicateImportIndexes.size === 1 ? "Row" : "Rows"} Matching An Existing Or Repeated Company And Role
          </label>}
          <ul>{importRows.slice(0, 4).map((item, index) => <li className={duplicateImportIndexes.has(index) ? "is-duplicate" : ""} key={`${item.company}-${item.role}-${index}`}>
            <span>{item.company}{duplicateImportIndexes.has(index) && <em>Duplicate</em>}</span><small>{item.role} · {item.status}</small>
          </li>)}</ul>
          {importRows.length > 4 && <small>And {importRows.length - 4} More</small>}
          {skipDuplicates && importRows.length > 0 && rowsToImport.length === 0 && <p className="csv-import-empty">All Rows Match Existing Applications Or Repeated Rows. Clear The Duplicate Option To Import Them Anyway.</p>}
          <div className="csv-import-actions"><button type="button" disabled={importBusy} onClick={() => { setImportRows(null); setImportError(""); }}>Cancel</button><button type="button" disabled={importBusy || !rowsToImport.length} onClick={confirmImport}>{importBusy ? "Importing…" : `Import ${rowsToImport.length} ${rowsToImport.length === 1 ? "Application" : "Applications"}`}</button></div>
        </section>}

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
            {option === "Follow-Ups" ? "Due Follow-Ups" : option}{option === "Interviews" ? ` · ${applications.filter(item => item.interviewAt && new Date(item.interviewAt).getTime() >= now).length}` : ""}
            {option === "Follow-Ups" ? ` · ${dueFollowUpCount}` : ""}
          </button>)}
        </div>

        <div className="workspace-view-toggle" role="group" aria-label="Application view">
          {["list", "board"].map(option => (
            <button type="button" key={option} aria-pressed={view === option}
              onClick={() => { setView(option); setSelectedIds(new Set()); }}>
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

        {view === "list" && visible.length > 0 && <div className="application-bulk-tools">
          <label className="application-select-all"><input type="checkbox" checked={allVisibleSelected} onChange={toggleAllVisible} />Select All Visible</label>
          {selectedVisible.length > 0 && <div className="application-bulk-toolbar" role="toolbar" aria-label="Bulk application actions">
            <span>{selectedVisible.length} Selected</span>
            <label>Move To<select value={bulkStatus} onChange={event => setBulkStatus(event.target.value)}>{statuses.map(status => <option key={status}>{status}</option>)}</select></label>
            <button type="button" disabled={bulkBusy} onClick={applyBulkStatus}>{bulkBusy ? "Updating…" : "Update Status"}</button>
            <button type="button" disabled={bulkBusy} onClick={() => setSelectedIds(new Set())}>Clear</button>
          </div>}
        </div>}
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
            <label className="application-row-select"><input type="checkbox" checked={selectedIds.has(item._id)} onChange={() => toggleSelection(item)} aria-label={`Select ${item.company}`} /></label>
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
