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

      <h3>Upcoming Reminders</h3>
      {upcoming.length === 0 && <p>No Events Yet</p>}
      {upcoming.map(event => (
        <button
          className="reminder-row"
          key={event.item._id + event.type}
          onClick={() => onEdit(event.item)}
        >
          <span>{event.type} · {event.item.company}</span>
          <time>{event.date.toLocaleString()}</time>
        </button>
      ))}
    </section>
  );
}
