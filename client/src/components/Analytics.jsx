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
      <div className="analytics-heading">
        <div><span className="analytics-kicker">YOUR SEARCH DATA</span><h2>Application Analytics</h2></div>
        <p>See How Your Tracked Applications Are Distributed By Status</p>
      </div>

      <div className="analytics-summary">
        <div><span>Tracked Applications</span><strong>{total}</strong></div>
        <div><span>Offer Rate</span><strong>{offerRate}%</strong></div>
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
            <div className="analytics-track" role="progressbar" aria-label={`${status} Applications`}
              aria-valuemin="0" aria-valuemax="100" aria-valuenow={percentage}>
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
