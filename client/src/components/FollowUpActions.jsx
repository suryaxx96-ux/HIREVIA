import { useState } from "react";

export default function FollowUpActions({ item, now, onEdit, onUpdate }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const overdue = new Date(item.followUpAt).getTime() < now;

  async function update(changes) {
    setBusy(true);
    setError("");

    try {
      await onUpdate(item._id, changes);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="followup-card">
      <div>
        <strong>{item.company}</strong>
        <p>{item.role}</p>
        <small>
          {overdue ? "Overdue" : "Upcoming"} ·{" "}
          {new Date(item.followUpAt).toLocaleString()}
        </small>
      </div>

      <div className="followup-actions">
        <button disabled={busy} onClick={() => onEdit(item)}>Edit</button>
        <button disabled={busy} onClick={() =>
          update({ followUpAt: new Date(Date.now() + 86400000).toISOString(), followUpCompletedAt: null })
        }>Snooze 24h</button>
        <button className="followup-complete" disabled={busy} onClick={() =>
          update({ followUpCompletedAt: new Date().toISOString() })
        }>{busy ? "Saving…" : "Mark Done"}</button>
        <button disabled={busy} onClick={() => update({ followUpAt: null, followUpCompletedAt: null })}>
          Clear reminder
        </button>
      </div>

      {error && <p role="alert">{error}</p>}
    </article>
  );
}
