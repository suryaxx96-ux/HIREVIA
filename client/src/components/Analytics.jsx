import "./Analytics.css";

const statuses = ["Saved", "Applied", "Interview", "Offer", "Rejected"];

export default function Analytics({ applications }) {
  const total = applications.length;
  const counts = Object.fromEntries(
    statuses.map(status => [
      status,
      applications.filter(app => app.status === status).length
    ])
  );

  const offerRate = total
    ? Math.round((counts.Offer / total) * 100)
    : 0;

  return (
    <section className="analytics-panel">
      <h2>Application analytics</h2>
      <p>Current status of your tracked applications.</p>

      <div className="analytics-summary">
        <strong>{offerRate}%</strong>
        <span>Offer rate across {total} applications</span>
      </div>

      {statuses.map(status => {
        const percentage = total
          ? Math.round((counts[status] / total) * 100)
          : 0;

        return (
          <div className="analytics-row" key={status}>
            <div className="analytics-label">
              <span>{status}</span>
              <strong>{counts[status]} ({percentage}%)</strong>
            </div>
            <div className="analytics-track">
              <div
                className={"analytics-fill " + status.toLowerCase()}
                style={{ width: percentage + "%" }}
              />
            </div>
          </div>
        );
      })}
    </section>
  );
}
