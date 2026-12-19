import "./ApplicationPipeline.css";

const stages = ["Saved", "Applied", "Interview", "Offer", "Rejected"];

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" :
    new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(date);
}

export default function ApplicationPipeline({ applications, pending, onEdit, onStatusChange }) {
  return (
    <div className="pipeline-board" aria-label="Application pipeline" tabIndex={0}>
      {stages.map(stage => {
        const items = applications.filter(item => item.status === stage);
        return (
          <section className="pipeline-stage" data-stage={stage} key={stage}>
            <header className="pipeline-stage-header">
              <h3><span className="pipeline-dot" />{stage}</h3>
              <span className="pipeline-count">{items.length}</span>
            </header>
            <div className="pipeline-cards">
              {items.length ? items.map(item => {
                const interview = formatDate(item.interviewAt);
                const followUp = formatDate(item.followUpAt);
                return (
                  <article className="pipeline-card" key={item._id}>
                    <h4>{item.company}</h4>
                    <p className="pipeline-role">{item.role}</p>
                    {interview && <p className="pipeline-date">Interview · {interview}</p>}
                    {followUp && <p className="pipeline-date">Follow-up · {followUp}</p>}
                    <label className="pipeline-status">
                      Move to
                      <select value={item.status} disabled={Boolean(pending)}
                        aria-label={"Move " + item.company + " to stage"}
                        onChange={event => onStatusChange(item, event.target.value)}>
                        {stages.map(option => <option key={option}>{option}</option>)}
                      </select>
                    </label>
                    <button type="button" className="pipeline-edit" onClick={() => onEdit(item)}>
                      Edit details
                    </button>
                  </article>
                );
              }) : <p className="pipeline-empty">No applications</p>}
            </div>
          </section>
        );
      })}
    </div>
  );
}
