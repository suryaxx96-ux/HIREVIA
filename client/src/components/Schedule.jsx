import { useState } from "react";
import "./Schedule.css";

function dateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

export default function Schedule({ applications, onEdit }) {
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });

  const events = applications.flatMap(item =>
    [
      ["Interview", item.interviewAt],
      ["Follow-up", item.followUpAt]
    ].filter(([, value]) => value).map(([type, value]) => ({
      type,
      date: new Date(value),
      item
    }))
  ).filter(event => !Number.isNaN(event.date.getTime()))
    .sort((a, b) => a.date - b.date);

  const days = new Date(
    month.getFullYear(), month.getMonth() + 1, 0
  ).getDate();

  function moveMonth(offset) {
    setMonth(new Date(
      month.getFullYear(), month.getMonth() + offset, 1
    ));
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcoming = events.filter(event => event.date >= today);

  return (
    <section className="schedule-panel">
      <div className="schedule-heading">
        <h2>Your Calendar</h2>
        <div className="schedule-controls">
          <button onClick={() => moveMonth(-1)} aria-label="Previous month">←</button>
          <strong>{month.toLocaleDateString("en-US", {
            month: "long", year: "numeric"
          })}</strong>
          <button onClick={() => moveMonth(1)} aria-label="Next month">→</button>
        </div>
      </div>

      <div className="schedule-grid">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(day => (
          <div className="weekday" key={day}>{day}</div>
        ))}

        {Array.from({ length: (month.getDay() + 6) % 7 }, (_, i) => (
          <div className="calendar-day blank" key={"blank" + i} />
        ))}

        {Array.from({ length: days }, (_, i) => {
          const key = dateKey(new Date(
            month.getFullYear(), month.getMonth(), i + 1
          ));

          return (
            <div className={"calendar-day" + (key === dateKey(new Date()) ? " is-today" : "")} key={key}>
              <span>{i + 1}</span>
              {events.filter(event => dateKey(event.date) === key).slice(0, 1)
                .map(event => (
                  <button
                    className={"calendar-event " + (event.type === "Follow-up" ? "follow" : "")}
                    key={event.item._id + event.type}
                    onClick={() => onEdit(event.item)}
                    aria-label={`${event.type} for ${event.item.company}`}
                    title={`${event.type} · ${event.item.company}`}
                  >
                    {event.type} · {event.item.company}
                  </button>
                ))}
            </div>
          );
        })}
      </div>

      <div className="schedule-upcoming-heading"><h3>Coming Up</h3><span>{upcoming.length} {upcoming.length === 1 ? "Event" : "Events"}</span></div>
      {upcoming.length === 0 ? <p className="schedule-empty">Nothing Scheduled Yet. Add An Interview Or Follow-Up To See It Here</p> : <>
        <button className="schedule-next-event" type="button" onClick={() => onEdit(upcoming[0].item)}>
          <span className={"schedule-event-symbol " + (upcoming[0].type === "Follow-up" ? "follow" : "interview")} aria-hidden="true">{upcoming[0].type === "Interview" ? "↗" : "✓"}</span>
          <span className="schedule-next-copy"><small>NEXT {upcoming[0].type.toUpperCase()}</small><strong>{upcoming[0].item.company}</strong><span>{upcoming[0].item.role}</span></span>
          <time dateTime={upcoming[0].date.toISOString()}>{upcoming[0].date.toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</time>
        </button>
        {upcoming.slice(1, 3).map(event => (
          <button className="reminder-row" key={event.item._id + event.type} onClick={() => onEdit(event.item)}>
            <span>{event.type} · {event.item.company}</span>
            <time dateTime={event.date.toISOString()}>{event.date.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</time>
          </button>
        ))}
      </>}
    </section>
  );
}
