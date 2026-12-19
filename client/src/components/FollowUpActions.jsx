import { useState } from "react";

export default function FollowUpActions({ item, now, onEdit, onUpdate }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const overdue = new Date(item.followUpAt).getTime() < now;

  async function update(date) {
    setBusy(true);
    setError("");

    try {
      await onUpdate(item._id, date);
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
          update(new Date(Date.now() + 86400000).toISOString())
        }>Snooze 24h</button>
        <button disabled={busy} onClick={() => update(null)}>
          Clear reminder
        </button>
      </div>

      {error && <p role="alert">{error}</p>}
    </article>
  );
}
