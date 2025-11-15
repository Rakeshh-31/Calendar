// src/App.jsx
import React, { useEffect, useMemo, useState } from "react";
import {
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  addDays,
  addMonths,
  subMonths,
  format,
  isSameDay,
  isSameMonth,
  parseISO,
  startOfDay
} from "date-fns";
import eventsData from "./data/events.json";

/*
  Premium Calendar App - Single file
  - Clear function and variable names for readability
  - Small components inside the same file for structure
  - Tailwind utility classes for styling (assumes Tailwind is setup)
*/

const COLOR_NAMES = ["indigo", "emerald", "amber", "rose", "sky"];

function colorIndexFromString(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (h << 5) - h + s.charCodeAt(i);
    h |= 0;
  }
  return Math.abs(h) % COLOR_NAMES.length;
}

/* Header section with month title and controls */
function Header({ currentMonth, onPrev, onNext, onToday, onOpenAdd }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="text-3xl font-semibold tracking-tight">{format(currentMonth, "MMMM yyyy")}</div>
        <div className="text-sm text-gray-500 mt-1">{format(currentMonth, "LLLL yyyy")}</div>
      </div>

      <div className="flex items-center gap-3">
        <button onClick={onPrev} className="h-10 w-10 rounded-lg bg-white/80 shadow-sm hover:shadow-md flex items-center justify-center text-gray-700">
          ◀
        </button>

        <button onClick={onToday} className="h-10 px-3 rounded-lg bg-white/80 shadow-sm hover:shadow-md text-sm">
          Today
        </button>

        <button onClick={onNext} className="h-10 w-10 rounded-lg bg-white/80 shadow-sm hover:shadow-md flex items-center justify-center text-gray-700">
          ▶
        </button>

        <button onClick={onOpenAdd} className="ml-2 px-4 h-10 rounded-lg bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-lg hover:opacity-95">
          Add Event
        </button>
      </div>
    </div>
  );
}

/* Small chip that represents an event inside a day cell or detail panel */
function EventChip({ event }) {
  const idx = colorIndexFromString(String(event.title) + String(event.id));
  const tone = COLOR_NAMES[idx];
  const toneClass = tone === "indigo" ? "indigo" : tone === "emerald" ? "emerald" : tone === "amber" ? "amber" : tone === "rose" ? "rose" : "sky";

  return (
    <div className={`chip ${toneClass} px-3 py-1 rounded-md text-xs font-medium mb-2 flex items-center justify-between`} title={`${event.title} • ${format(event.startDate, "HH:mm")}`}>
      <span className="truncate" style={{ maxWidth: "120px" }}>{event.title}</span>
      <span className="ml-2 text-[11px] opacity-80">{format(event.startDate, "HH:mm")}</span>
    </div>
  );
}

/* Day details panel (shows events for the selected day) */
function DayDetails({ date, eventsForDate }) {
  return (
    <div className="mt-6 bg-white/80 p-4 rounded-lg shadow-inner border border-gray-100">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-lg font-semibold">{format(date, "PPP")}</div>
          <div className="text-sm text-gray-500">{(eventsForDate || []).length} events</div>
        </div>
      </div>

      <div className="mt-3 space-y-3">
        {(eventsForDate || []).length === 0 && <div className="text-gray-500">No events scheduled for this day.</div>}
        {(eventsForDate || []).map((ev) => (
          <div key={ev.id} className="p-3 rounded-md bg-white shadow-sm flex items-center justify-between">
            <div>
              <div className="font-semibold">{ev.title}</div>
              <div className="text-xs text-gray-600">{format(ev.startDate, "HH:mm")} • {Math.max(1, Math.round((ev.endDate - ev.startDate) / 60000))} min</div>
            </div>
            <div className="text-xs text-gray-500">ID: {ev.id}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Floating modal to create a new event */
function EventModal({ visible, onClose, onCreate, formState, setFormState, error }) {
  if (!visible) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className="relative w-full max-w-md bg-white rounded-xl shadow-xl p-5 z-10">
        <div className="text-lg font-semibold mb-2">Create Event</div>

        <form onSubmit={onCreate} className="space-y-3">
          <div>
            <label className="text-sm text-gray-600">Title</label>
            <input required value={formState.title} onChange={(e) => setFormState({ ...formState, title: e.target.value })} className="w-full mt-1 p-2 border rounded" />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="text-sm text-gray-600">Date</label>
              <input required type="date" value={formState.date} onChange={(e) => setFormState({ ...formState, date: e.target.value })} className="w-full mt-1 p-2 border rounded" />
            </div>

            <div>
              <label className="text-sm text-gray-600">Start</label>
              <input required type="time" value={formState.start} onChange={(e) => setFormState({ ...formState, start: e.target.value })} className="w-full mt-1 p-2 border rounded" />
            </div>

            <div>
              <label className="text-sm text-gray-600">Duration (min)</label>
              <input required type="number" min={1} value={formState.durationMinutes} onChange={(e) => setFormState({ ...formState, durationMinutes: Number(e.target.value) })} className="w-full mt-1 p-2 border rounded" />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-sm text-red-600">{error}</div>
            <div className="flex gap-2">
              <button type="button" onClick={onClose} className="px-3 py-2 bg-gray-100 rounded">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded">Create</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

/* Single day cell in calendar grid */
function DayCell({ day, isCurrentMonth, isToday, events, onSelect }) {
  const arranged = useMemo(() => {
    const columns = [];
    const assignments = [];
    for (const ev of events) {
      let placed = false;
      for (let i = 0; i < columns.length; i++) {
        const last = columns[i][columns[i].length - 1];
        if (ev.startDate >= last.endDate) {
          columns[i].push(ev);
          assignments.push({ ev, col: i });
          placed = true;
          break;
        }
      }
      if (!placed) {
        columns.push([ev]);
        assignments.push({ ev, col: columns.length - 1 });
      }
    }
    return { assignments, columnsCount: columns.length };
  }, [events]);

  return (
    <div
      tabIndex={0}
      role="button"
      onClick={() => onSelect(day)}
      className={`cell p-3 min-h-[120px] cursor-pointer border ${isCurrentMonth ? "bg-white" : "bg-gray-100"} ${isToday ? "today" : ""} rounded-lg`}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex items-center gap-3">
          {isToday ? (
            <div className="pnum" aria-hidden>{format(day, "d")}</div>
          ) : (
            <div className={`font-medium ${isCurrentMonth ? "text-gray-800" : "text-gray-400"}`}>{format(day, "d")}</div>
          )}
        </div>
        <div className="text-xs text-gray-400">{format(day, "EEE")}</div>
      </div>

      <div className="flex-1">
        {arranged.assignments.slice(0, 3).map(({ ev }) => (
          <div key={ev.id} className={`chip ${COLOR_NAMES[colorIndexFromString(String(ev.title) + String(ev.id))]} text-xs rounded-md mb-2 px-2 py-1`} title={`${ev.title} • ${format(ev.startDate, "HH:mm")}`}>
            <div className="flex items-center justify-between">
              <span className="truncate" style={{ maxWidth: 120 }}>{ev.title}</span>
              <span className="ml-2 text-[10px] opacity-80">{format(ev.startDate, "HH:mm")}</span>
            </div>
          </div>
        ))}
        {events.length > 3 && <div className="text-[11px] text-gray-500">+{events.length - 3} more</div>}
      </div>

      {arranged.columnsCount > 1 && <div className="text-[11px] text-gray-500 mt-2">Overlaps: {arranged.columnsCount}</div>}
    </div>
  );
}

/* Main App component */
export default function App() {
  const today = startOfDay(new Date());
  const [currentMonth, setCurrentMonth] = useState(startOfMonth(today));
  const [selectedDay, setSelectedDay] = useState(today);

  const [staticEvents, setStaticEvents] = useState([]);
  const [localEvents, setLocalEvents] = useState([]);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formState, setFormState] = useState({ title: "", date: format(today, "yyyy-MM-dd"), start: "09:00", durationMinutes: 60 });
  const [formError, setFormError] = useState("");

  useEffect(() => setStaticEvents(eventsData || []), []);
  useEffect(() => {
    try {
      const raw = localStorage.getItem("calendar_user_events");
      if (raw) setLocalEvents(JSON.parse(raw));
    } catch {
      setLocalEvents([]);
    }
  }, []);
  useEffect(() => {
    try { localStorage.setItem("calendar_user_events", JSON.stringify(localEvents)); }
    catch {}
  }, [localEvents]);

  const mergedEvents = useMemo(() => {
    const merged = [...staticEvents, ...localEvents];
    return merged.map((e) => {
      try {
        const s = parseISO(e.date + "T" + e.start + ":00");
        const ed = new Date(s.getTime() + (e.durationMinutes || 60) * 60000);
        return { ...e, startDate: s, endDate: ed };
      } catch {
        const fallback = new Date(e.date + "T12:00:00");
        return { ...e, startDate: fallback, endDate: new Date(fallback.getTime() + 3600000) };
      }
    });
  }, [staticEvents, localEvents]);

  const eventsByDate = useMemo(() => {
    const m = {};
    for (const ev of mergedEvents) {
      const k = format(ev.startDate, "yyyy-MM-dd");
      if (!m[k]) m[k] = [];
      m[k].push(ev);
    }
    Object.keys(m).forEach((k) => m[k].sort((a, b) => a.startDate - b.startDate));
    return m;
  }, [mergedEvents]);

  function goToPreviousMonth() { setCurrentMonth((m) => subMonths(m, 1)); }
  function goToNextMonth() { setCurrentMonth((m) => addMonths(m, 1)); }
  function goToToday() { setCurrentMonth(startOfMonth(today)); setSelectedDay(today); }

  function calendarGrid() {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 });
    const rows = [];
    let current = start;
    while (current <= end) {
      const week = [];
      for (let i = 0; i < 7; i++) {
        week.push(current);
        current = addDays(current, 1);
      }
      rows.push(week);
    }
    return rows;
  }

  function handleCreateEvent(e) {
    e.preventDefault();
    setFormError("");
    if (!formState.title.trim()) { setFormError("Title is required"); return; }
    if (!formState.date) { setFormError("Date is required"); return; }
    if (!formState.start) { setFormError("Start time is required"); return; }

    const newEv = {
      id: Date.now(),
      title: formState.title.trim(),
      date: formState.date,
      start: formState.start,
      durationMinutes: Number(formState.durationMinutes) || 60
    };

    setLocalEvents((s) => [...s, newEv]);
    setIsModalOpen(false);
    setFormState({ title: "", date: format(selectedDay, "yyyy-MM-dd"), start: "09:00", durationMinutes: 60 });
  }

  const weeks = calendarGrid();

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <style>{`
        @keyframes smoke {0%{opacity:0;transform:scale(.9) translateY(0);filter:blur(6px)}40%{opacity:.45;transform:scale(1.02) translateY(-6px);filter:blur(10px)}100%{opacity:0;transform:scale(1.06) translateY(-10px);filter:blur(20px)}}
        .cell{position:relative;overflow:hidden;border-radius:12px;border-width:1px;border-style:solid;transition:transform .22s cubic-bezier(.2,.9,.2,1),box-shadow .22s ease}
        .cell::before{content:"";position:absolute;inset:-20%;pointer-events:none;background:radial-gradient(closest-side,rgba(99,102,241,.10),rgba(99,102,241,.02));opacity:0;transform:scale(.95);transition:opacity .28s ease,transform .28s ease,filter .28s ease;filter:blur(8px)}
        .cell:hover{transform:translateY(-6px);box-shadow:0 20px 40px rgba(15,23,42,.10);z-index:20}
        .cell:hover::before{opacity:1;transform:scale(1.06);animation:smoke 1.6s ease-out}
        .today{background:linear-gradient(135deg,rgba(124,58,237,.14),rgba(79,70,229,.1));border-color:rgba(79,70,229,.25)!important;box-shadow:0 24px 48px -18px rgba(79,70,229,.28)}
        .pnum{width:40px;height:40px;display:flex;align-items:center;justify-content:center;border-radius:9999px;font-weight:700;font-size:.95rem;background:linear-gradient(90deg,#6d28d9,#4f46e5);color:#fff;box-shadow:0 6px 18px rgba(79,70,229,.22)}
        .chip{border-radius:8px;padding:.35rem .5rem;font-size:.78rem;margin-bottom:.28rem;box-shadow:0 6px 14px rgba(2,6,23,.03);transition:transform .18s ease,box-shadow .18s ease}
        .chip:hover{transform:translateX(6px);box-shadow:0 12px 24px rgba(2,6,23,.12)}
        .indigo{background:linear-gradient(90deg,rgba(99,102,241,.12),rgba(124,58,237,.06));color:#4f46e5}
        .emerald{background:linear-gradient(90deg,rgba(16,185,129,.1),rgba(34,197,94,.04));color:#059669}
        .amber{background:linear-gradient(90deg,rgba(250,204,21,.12),rgba(245,158,11,.04));color:#b45309}
        .rose{background:linear-gradient(90deg,rgba(251,113,133,.1),rgba(244,63,94,.04));color:#db2777}
        .sky{background:linear-gradient(90deg,rgba(56,189,248,.1),rgba(14,165,233,.04));color:#0369a1}
      `}</style>

      <div className="bg-white/70 backdrop-blur-sm rounded-2xl shadow-2xl p-6 border border-gray-100">
        <Header
          currentMonth={currentMonth}
          onPrev={goToPreviousMonth}
          onNext={goToNextMonth}
          onToday={goToToday}
          onOpenAdd={() => setIsModalOpen(true)}
        />

        <div className="grid grid-cols-7 gap-3 text-center text-sm text-gray-500 mt-6 mb-2">
          {["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].map((d) => <div key={d} className="font-medium">{d}</div>)}
        </div>

        <div className="grid grid-cols-7 gap-3">
          {weeks.map((week, wi) => (
            <React.Fragment key={wi}>
              {week.map((day) => {
                const key = format(day, "yyyy-MM-dd");
                const eventsForDay = eventsByDate[key] || [];
                const todayMark = isSameDay(day, today);
                const inMonth = isSameMonth(day, currentMonth);

                return (
                  <DayCell
                    key={key}
                    day={day}
                    isCurrentMonth={inMonth}
                    isToday={todayMark}
                    events={eventsForDay}
                    onSelect={(d) => setSelectedDay(d)}
                  />
                );
              })}
            </React.Fragment>
          ))}
        </div>

        <DayDetails date={selectedDay} eventsForDate={eventsByDate[format(selectedDay, "yyyy-MM-dd")] || []} />
      </div>

      <EventModal
        visible={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreate={handleCreateEvent}
        formState={formState}
        setFormState={setFormState}
        error={formError}
      />

    </div>
  );
}
