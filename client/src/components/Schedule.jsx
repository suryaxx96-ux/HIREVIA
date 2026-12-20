import { useEffect, useState } from "react";
import "./Schedule.css";

function dateKey(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0")
  ].join("-");
}

function escapeIcs(value) {
  return String(value || "").replace(/\\/g, "\\\\").replace(/\r\n|\r|\n/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
}

function icsDate(value) {
  return new Date(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function storedNotificationPreference() {
  if (typeof window === "undefined") return false;
  try { return window.localStorage.getItem("hirevia_browser_reminders") === "on"; }
  catch { return false; }
}

function foldIcsLine(value) {
  const lines = [];
  let line = "";
  let bytes = 0;
  for (const character of value) {
    const size = new TextEncoder().encode(character).length;
    if (bytes + size > 75) {
      lines.push(line);
      line = " " + character;
      bytes = 1 + size;
    } else {
      line += character;
      bytes += size;
    }
  }
  lines.push(line);
  return lines.join("\r\n");
}

export default function Schedule({ applications, onEdit, onReminderChange }) {
  const [pendingFollowUp, setPendingFollowUp] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [exportNotice, setExportNotice] = useState("");
  const [notificationPermission, setNotificationPermission] = useState(() =>
    typeof window !== "undefined" && "Notification" in window ? window.Notification.permission : "unsupported"
  );
  const [notificationsEnabled, setNotificationsEnabled] = useState(storedNotificationPreference);
  const [notificationMessage, setNotificationMessage] = useState("");
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));

  const events = applications.flatMap(item =>
    [
      ["Interview", item.interviewAt],
      ["Follow-up", item.followUpAt]
    ].filter(([type, value]) => value && (type !== "Follow-up" || !item.followUpCompletedAt)).map(([type, value]) => ({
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
    const nextMonth = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    setMonth(nextMonth);
    setSelectedDate(dateKey(nextMonth));
  }

  function goToToday() {
    const now = new Date();
    setMonth(new Date(now.getFullYear(), now.getMonth(), 1));
    setSelectedDate(dateKey(now));
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const upcoming = events.filter(event => event.date >= today);
  const selected = new Date(selectedDate + "T00:00:00");
  const selectedEvents = events.filter(event => dateKey(event.date) === selectedDate);
  const monthEvents = events.filter(event =>
    event.date.getFullYear() === month.getFullYear() && event.date.getMonth() === month.getMonth()
  );

  function exportMonth() {
    if (!monthEvents.length) {
      setExportNotice("No interviews or open follow-ups are scheduled this month.");
      return;
    }

    const stamp = icsDate(new Date());
    const lines = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//HIREVIA//Calendar Export//EN",
      "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      `X-WR-CALNAME:HIREVIA ${month.toLocaleDateString("en-US", { month: "long", year: "numeric" })}`
    ];
    for (const event of monthEvents) {
      const start = new Date(event.date);
      const end = new Date(start.getTime() + 30 * 60000);
      lines.push(
        "BEGIN:VEVENT",
        `UID:hirevia-${event.item._id}-${event.type.toLowerCase().replace(/[^a-z]/g, "")}-${dateKey(start)}@hirevia.app`,
        `DTSTAMP:${stamp}`,
        `DTSTART:${icsDate(start)}`,
        `DTEND:${icsDate(end)}`,
        `SUMMARY:${escapeIcs(`${event.type}: ${event.item.company}`)}`,
        `DESCRIPTION:${escapeIcs(`${event.item.role || "Job opportunity"} · HIREVIA`)}`,
        "END:VEVENT"
      );
    }
    lines.push("END:VCALENDAR");
    const content = lines.map(foldIcsLine).join("\r\n") + "\r\n";
    const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `hirevia-calendar-${month.getFullYear()}-${String(month.getMonth() + 1).padStart(2, "0")}.ics`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setExportNotice(`${monthEvents.length} Calendar ${monthEvents.length === 1 ? "Event" : "Events"} Exported`);
  }
  const overdueFollowUps = events.filter(event => event.type === "Follow-up" && event.date < today &&
    !["Offer", "Rejected"].includes(event.item.status));

  async function setBrowserReminders() {
    setNotificationMessage("");
    if (notificationPermission === "unsupported") {
      setNotificationMessage("This browser does not support notifications.");
      return;
    }
    if (notificationsEnabled) {
      try { window.localStorage.removeItem("hirevia_browser_reminders"); }
      catch { setNotificationMessage("Could Not Update Browser Reminder Settings."); return; }
      setNotificationsEnabled(false);
      setNotificationMessage("Browser reminders are off.");
      return;
    }

    let permission = notificationPermission;
    if (permission === "default") {
      permission = await window.Notification.requestPermission();
      setNotificationPermission(permission);
    }
    if (permission !== "granted") {
      setNotificationMessage("Notifications are blocked for HIREVIA in your browser settings.");
      return;
    }
    try { window.localStorage.setItem("hirevia_browser_reminders", "on"); }
    catch { setNotificationMessage("Could Not Save Browser Reminder Settings."); return; }
    setNotificationsEnabled(true);
    setNotificationMessage("Browser reminders are on while HIREVIA is open.");
  }

  useEffect(() => {
    if (!notificationsEnabled || notificationPermission !== "granted") return undefined;

    function notifyDueEvents() {
      const now = Date.now();
      const oneDay = 24 * 60 * 60 * 1000;
      const due = applications.flatMap(item => [
        { type: "Interview", value: item.interviewAt, item },
        { type: "Follow-up", value: item.followUpAt, completed: item.followUpCompletedAt, status: item.status, item }
      ]).filter(event => {
        if (!event.value) return false;
        const time = new Date(event.value).getTime();
        if (!Number.isFinite(time)) return false;
        if (event.type === "Interview") return time >= now && time <= now + oneDay;
        return !event.completed && !["Offer", "Rejected"].includes(event.status) && time <= now + oneDay;
      }).map(event => ({ ...event, key: `${event.item._id}-${event.type}-${event.value}` }));

      let notified = [];
      try { notified = JSON.parse(window.localStorage.getItem("hirevia_notified_events") || "[]"); }
      catch { notified = []; }
      const fresh = due.filter(event => !notified.includes(event.key));
      if (!fresh.length) return;

      const lines = fresh.slice(0, 3).map(event =>
        `${event.type}: ${event.item.company} · ${new Date(event.value).toLocaleString("en-US", { weekday: "short", hour: "numeric", minute: "2-digit" })}`
      );
      if (fresh.length > 3) lines.push(`And ${fresh.length - 3} more`);
      try {
        const notice = new window.Notification("HIREVIA · Upcoming Reminders", {
          body: lines.join("\n"),
          tag: "hirevia-upcoming-reminders"
        });
        notice.onclick = () => { window.focus(); notice.close(); };
        window.localStorage.setItem("hirevia_notified_events", JSON.stringify([...notified, ...fresh.map(event => event.key)].slice(-100)));
      } catch {
        setNotificationMessage("HIREVIA could not show a browser notification.");
      }
    }

    notifyDueEvents();
    const timer = window.setInterval(notifyDueEvents, 60000);
    return () => window.clearInterval(timer);
  }, [applications, notificationPermission, notificationsEnabled]);

  async function updateFollowUp(item, changes) {
    setPendingFollowUp(item._id);
    setActionNotice("");
    try {
      await onReminderChange(item._id, changes);
      setActionNotice(changes.followUpCompletedAt ? "Follow-up marked done." : "Follow-up moved to tomorrow.");
    } catch (error) {
      setActionNotice(error.message);
    } finally {
      setPendingFollowUp("");
    }
  }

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
          <button className="schedule-today" type="button" onClick={goToToday}
            disabled={month.getFullYear() === new Date().getFullYear() && month.getMonth() === new Date().getMonth() && selectedDate === dateKey(new Date())}>Today</button>
          <button className="schedule-export" type="button" onClick={exportMonth}>Export Month · {monthEvents.length}</button>
        </div>
      </div>

      <div className="schedule-notification-settings">
        <span>Browser Alerts <small>For Interviews And Follow-Ups Due Within 24 Hours. Works While HIREVIA Is Open.</small></span>
        <button type="button" onClick={setBrowserReminders} aria-pressed={notificationsEnabled}>
          {notificationPermission === "unsupported" ? "Not Supported" : notificationPermission === "denied" && !notificationsEnabled ? "Alerts Blocked" : notificationsEnabled ? "Turn Off Alerts" : "Enable Alerts"}
        </button>
      </div>
      {notificationMessage && <p className="schedule-export-notice" role="status">{notificationMessage}</p>}
      {exportNotice && <p className="schedule-export-notice" role="status">{exportNotice}</p>}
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
            <button type="button" className={`calendar-day${key === dateKey(new Date()) ? " is-today" : ""}${key === selectedDate ? " is-selected" : ""}`}
              key={key} aria-pressed={key === selectedDate}
              aria-label={`${new Date(key + "T00:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric" })}${events.some(event => dateKey(event.date) === key) ? ", has scheduled events" : ""}`}
              onClick={() => setSelectedDate(key)}>
              <span>{i + 1}</span>
              {events.filter(event => dateKey(event.date) === key).slice(0, 1).map(event => (
                <span className={`calendar-event ${event.type === "Follow-up" ? "follow" : "interview"}`}
                  key={event.item._id + event.type} title={`${event.type} · ${event.item.company}`}>
                  {event.type === "Interview" ? "Interview" : "Follow-Up"}
                </span>
              ))}
              {events.filter(event => dateKey(event.date) === key).length > 1 && <span className="calendar-more">+{events.filter(event => dateKey(event.date) === key).length - 1}</span>}
            </button>
          );
        })}
      </div>

      <div className="schedule-legend" aria-label="Calendar event key">
        <span><i className="interview" />Interview</span><span><i className="follow" />Follow-Up</span>
      </div>
      <section className="selected-day" aria-live="polite">
        <div className="selected-day-heading"><h3>{selected.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</h3><span>{selectedEvents.length} {selectedEvents.length === 1 ? "Event" : "Events"}</span></div>
        {selectedEvents.length ? selectedEvents.map(event => <div className="selected-day-row" key={event.item._id + event.type}>
          <button className="selected-day-event" onClick={() => onEdit(event.item)}>
            <i className={event.type === "Follow-up" ? "follow" : "interview"} />
            <span><strong>{event.type}</strong><small>{event.item.company} · {event.item.role}</small></span>
            <time dateTime={event.date.toISOString()}>{event.date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}</time>
          </button>
          {event.type === "Follow-up" && <div className="schedule-follow-actions">
            <button type="button" disabled={pendingFollowUp === event.item._id} onClick={() => updateFollowUp(event.item, { followUpCompletedAt: new Date().toISOString() })}>{pendingFollowUp === event.item._id ? "Saving…" : "Mark Done"}</button>
            <button type="button" disabled={pendingFollowUp === event.item._id} onClick={() => updateFollowUp(event.item, { followUpAt: new Date(Date.now() + 86400000).toISOString(), followUpCompletedAt: null })}>Snooze 1 Day</button>
          </div>}
        </div>) : <p className="selected-day-empty">Nothing Planned On This Day</p>}
        {actionNotice && <p className="schedule-action-notice" role="status">{actionNotice}</p>}
      </section>

      {overdueFollowUps.length > 0 && <section className="schedule-overdue" aria-labelledby="schedule-overdue-title">
        <div className="schedule-upcoming-heading"><h3 id="schedule-overdue-title">Overdue Follow-Ups</h3><span>{overdueFollowUps.length} {overdueFollowUps.length === 1 ? "Needs Review" : "Need Review"}</span></div>
        {overdueFollowUps.slice(0, 2).map(event => <button className="schedule-overdue-row" key={event.item._id + event.type} onClick={() => onEdit(event.item)}>
          <span className="schedule-overdue-mark" aria-hidden="true">!</span>
          <span><strong>{event.item.company}</strong><small>{event.item.role}</small></span>
          <time dateTime={event.date.toISOString()}>Due {event.date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}</time>
        </button>)}
        {overdueFollowUps.length > 2 && <p className="schedule-overdue-more">And {overdueFollowUps.length - 2} More To Review In Applications</p>}
      </section>}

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
