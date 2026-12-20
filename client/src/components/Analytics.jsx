import { useState } from "react";
import "./Analytics.css";

const statuses = ["Saved", "Applied", "Interview", "Offer", "Rejected"];
const weekMilliseconds = 7 * 24 * 60 * 60 * 1000;

function buildWeeklyActivity(applications, range) {
  const currentWeek = new Date();
  currentWeek.setHours(0, 0, 0, 0);
  const dayOffset = (currentWeek.getDay() + 6) % 7;
  currentWeek.setDate(currentWeek.getDate() - dayOffset);

  return Array.from({ length: range }, (_, index) => {
    const start = new Date(currentWeek.getTime() - (range - 1 - index) * weekMilliseconds);
    const end = new Date(start.getTime() + weekMilliseconds);
    const count = applications.filter(application => {
      const date = new Date(application.createdAt || application.appliedAt || 0);
      return !Number.isNaN(date.getTime()) && date >= start && date < end;
    }).length;
    return {
      label: start.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      start: start.toISOString(),
      end: end.toISOString(),
      count,
      current: index === range - 1
    };
  });
}

export default function Analytics({ applications, onSelectStatus, onSelectWeek, onAddApplication }) {
  const [weeklyGoal, setWeeklyGoal] = useState(() => {
    try {
      const savedGoal = Number(window.localStorage.getItem("hirevia_weekly_application_goal"));
      return Number.isFinite(savedGoal) && savedGoal >= 1 && savedGoal <= 50 ? savedGoal : 5;
    } catch {
      return 5;
    }
  });
  const [activityRange, setActivityRange] = useState(8);
  const total = applications.length;
  const counts = Object.fromEntries(statuses.map(status => [
    status, applications.filter(application => application.status === status).length
  ]));
  const interviewRate = total ? Math.round((counts.Interview / total) * 100) : 0;
  const offerRate = total ? Math.round((counts.Offer / total) * 100) : 0;
  const weeklyActivity = buildWeeklyActivity(applications, activityRange);
  const thisWeekApplications = weeklyActivity.at(-1)?.count || 0;
  const weeklyGoalProgress = Math.min(100, Math.round((thisWeekApplications / weeklyGoal) * 100));
  const maxWeekly = Math.max(1, ...weeklyActivity.map(week => week.count));
  const comparisonLength = activityRange / 2;
  const recentPeriod = weeklyActivity.slice(comparisonLength).reduce((sum, week) => sum + week.count, 0);
  const priorPeriod = weeklyActivity.slice(0, comparisonLength).reduce((sum, week) => sum + week.count, 0);
  const paceDifference = recentPeriod - priorPeriod;
  const comparisonLabel = `${comparisonLength} Weeks`;
  const paceLabel = paceDifference > 0
    ? `+${paceDifference} Vs. The Prior ${comparisonLabel}`
    : paceDifference < 0
      ? `${paceDifference} Vs. The Prior ${comparisonLabel}`
      : `The Same Pace As The Prior ${comparisonLabel}`;

  function changeWeeklyGoal(nextGoal) {
    const next = Math.min(50, Math.max(1, nextGoal));
    setWeeklyGoal(next);
    try {
      window.localStorage.setItem("hirevia_weekly_application_goal", String(next));
    } catch {
      // Keep the control usable when browser storage is unavailable.
    }
  }

  function exportAnalytics() {
    const rows = [
      ["Metric", "Value", "Details"],
      ["Tracked Applications", total, "Across All Stages"],
      ["Interview Rate", `${interviewRate}%`, `${counts.Interview} Applications`],
      ["Offer Rate", `${offerRate}%`, `${counts.Offer} Applications`],
      ...statuses.map(status => [
        `${status} Applications`, counts[status], `${total ? Math.round((counts[status] / total) * 100) : 0}% Of Tracked Applications`
      ]),
      ["Weekly Application Goal", weeklyGoal, "Applications Per Week"],
      ["Applications Added This Week", thisWeekApplications, `${weeklyGoalProgress}% Of Weekly Goal`],
      ["Selected Activity Range", activityRange, "Weeks"],
      ...weeklyActivity.map(week => [
        `Week Of ${week.label}`, week.count, week.current ? "Current Week" : "Weekly Activity"
      ])
    ];
    const csv = rows.map(row => row.map(value => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `hirevia-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="analytics-panel">
      <div className="analytics-heading">
        <div><span className="analytics-kicker">APPLICATION INSIGHTS</span><h2>Analytics</h2>
          <p>See Where Your Search Stands And How It Is Moving Forward</p>
        </div>
        <button type="button" className="analytics-export-button" onClick={exportAnalytics}>Export Analytics</button>
      </div>

      <div className="analytics-summary">
        <div><span>Tracked Applications</span><strong>{total}</strong><small>Across All Stages</small></div>
        <div><span>Interview Rate</span><strong>{interviewRate}%</strong><small>Of Tracked Applications</small></div>
        <div><span>Offer Rate</span><strong>{offerRate}%</strong><small>Of Tracked Applications</small></div>
      </div>

      <div className="analytics-detail-grid">
        <section className="analytics-detail-card" aria-labelledby="analytics-stage-title">
          <div className="analytics-card-heading"><div><span className="analytics-section-kicker">PROGRESS</span><h3 id="analytics-stage-title">Current Application Status</h3></div>
            <span className="analytics-card-icon" aria-hidden="true">◉</span></div>
          <p className="analytics-card-description">A Clear View Of How Your Opportunities Are Distributed</p>
          <div className="analytics-status-list">
            {statuses.map(status => {
              const percentage = total ? Math.round((counts[status] / total) * 100) : 0;
              return <button type="button" className="analytics-row analytics-row-button" key={status}
                disabled={!counts[status] || !onSelectStatus} onClick={() => onSelectStatus(status)}
                aria-label={`View ${counts[status]} ${status} applications, ${percentage}% of the total`}>
                <span className="analytics-label"><span className={`analytics-status-dot ${status.toLowerCase()}`} />
                  <span className="analytics-status-name">{status}</span><strong>{counts[status]}</strong><span className="analytics-view-cue" aria-hidden="true">View →</span></span>
                <span className="analytics-track" role="progressbar" aria-label={`${status} Applications`}
                  aria-valuemin="0" aria-valuemax="100" aria-valuenow={percentage}>
                  <span className={`analytics-fill ${status.toLowerCase()}`} style={{ width: `${percentage}%` }} />
                </span>
              </button>;
            })}
          </div>
        </section>

        <section className="analytics-detail-card analytics-activity-card" aria-labelledby="analytics-activity-title">
          <div className="analytics-card-heading"><div><span className="analytics-section-kicker">RECENT MOMENTUM</span><h3 id="analytics-activity-title">Applications Added</h3></div>
            <span className="analytics-card-icon" aria-hidden="true">↗</span></div>
          <p className="analytics-card-description">New Applications Tracked Each Week</p>
          <div className="analytics-momentum">
            <div><span>Latest {activityRange / 2} Weeks</span><strong>{recentPeriod}</strong><small>Applications Added</small></div>
            <span className={`analytics-momentum-change${paceDifference > 0 ? " positive" : paceDifference < 0 ? " negative" : " steady"}`}>
              {paceDifference === 0 && recentPeriod === 0 ? "No Applications Added In Either Period" : paceLabel}
            </span>
          </div>
          <div className="analytics-weekly-goal">
            <div className="analytics-weekly-goal-heading">
              <div><span>This Week</span><strong>{thisWeekApplications} Of {weeklyGoal} Applications</strong></div>
              <div className="analytics-goal-controls" aria-label="Weekly Application Goal">
                <span>Weekly Goal</span>
                <button type="button" aria-label="Decrease Weekly Application Goal" disabled={weeklyGoal <= 1}
                  onClick={() => changeWeeklyGoal(weeklyGoal - 1)}>−</button>
                <button type="button" aria-label="Increase Weekly Application Goal" disabled={weeklyGoal >= 50}
                  onClick={() => changeWeeklyGoal(weeklyGoal + 1)}>+</button>
              </div>
            </div>
            <div className="analytics-goal-track" role="progressbar" aria-label="Weekly Application Goal Progress"
              aria-valuemin="0" aria-valuemax={weeklyGoal} aria-valuenow={Math.min(thisWeekApplications, weeklyGoal)}>
              <span style={{ width: `${weeklyGoalProgress}%` }} />
            </div>
            <small>{thisWeekApplications >= weeklyGoal ? "Weekly Goal Reached" : `${weeklyGoal - thisWeekApplications} More To Reach Your Goal`}</small>
          </div>
          {total === 0 ? (
            <div className="analytics-empty-chart">
              <span className="analytics-empty-chart-icon" aria-hidden="true">↗</span>
              <strong>Your Weekly Activity Will Appear Here</strong>
              <p>Add Your First Application To Start Tracking Your Search</p>
              {onAddApplication && <button type="button" onClick={onAddApplication}>Add Your First Application</button>}
            </div>
          ) : (
            <div className="activity-chart" role="group" aria-label="Weekly application additions. Select a week to view its applications.">
              <div className="activity-chart-grid"><span>Applications</span>
                <div className="activity-range-controls" role="group" aria-label="Activity Chart Range">
                  {[4, 8, 12].map(range => <button type="button" key={range} className={activityRange === range ? "active" : ""}
                    aria-pressed={activityRange === range} onClick={() => setActivityRange(range)}>{range}W</button>)}
                </div>
              </div>
              <div className="activity-bars" style={{ gridTemplateColumns: `repeat(${activityRange}, minmax(0, 1fr))` }}>
                {weeklyActivity.map(week => <button type="button" className={`activity-week${week.current ? " current" : ""}`} key={week.start}
                  disabled={!week.count || !onSelectWeek} onClick={() => onSelectWeek(week)}
                  aria-label={`View ${week.count} applications added in the week of ${week.label}`}>
                  <span className="activity-bar-value">{week.count}</span>
                  <span className="activity-bar-track"><span style={{ height: `${week.count ? Math.max(8, (week.count / maxWeekly) * 100) : 3}%` }} /></span>
                  <small>{week.label}</small>
                </button>)}
              </div>
            </div>
          )}
          {total > 0 && <p className="activity-chart-note">Based On When Each Application Was Added</p>}
        </section>
      </div>
    </section>
  );
}
