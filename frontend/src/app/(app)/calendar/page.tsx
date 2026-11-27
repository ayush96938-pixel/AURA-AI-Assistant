"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import api, { CalendarEvent } from "@/lib/api";
import { Calendar as CalendarIcon, Plus, Trash2, MapPin, Clock, X, ChevronLeft, ChevronRight, AlertCircle } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, addMonths, subMonths, isToday } from "date-fns";

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);

  // Form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [location, setLocation] = useState("");
  const [eventType, setEventType] = useState("personal");
  const [color, setColor] = useState("#3B82F6");
  const [error, setError] = useState("");

  useEffect(() => {
    loadEvents();
  }, []);

  const loadEvents = async () => {
    try {
      const data = await api.getEvents();
      setEvents(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!title.trim() || !startTime || !endTime) return;
    try {
      await api.createEvent({
        title: title.trim(),
        description: description.trim() || undefined,
        start_time: new Date(startTime).toISOString(),
        end_time: new Date(endTime).toISOString(),
        location: location.trim() || undefined,
        event_type: eventType,
        color,
      });
      setTitle("");
      setDescription("");
      setLocation("");
      setShowModal(false);
      loadEvents();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create event");
    }
  };

  const deleteEvent = async (id: number) => {
    await api.deleteEvent(id);
    loadEvents();
  };

  const days = eachDayOfInterval({
    start: startOfMonth(currentMonth),
    end: endOfMonth(currentMonth),
  });

  const selectedDayEvents = events.filter((e) =>
    isSameDay(new Date(e.start_time), selectedDate)
  );

  // Detect conflicts on selected day
  const hasConflict = (ev: CalendarEvent) => {
    const s1 = new Date(ev.start_time).getTime();
    const e1 = new Date(ev.end_time).getTime();
    return selectedDayEvents.some((other) => {
      if (other.id === ev.id) return false;
      const s2 = new Date(other.start_time).getTime();
      const e2 = new Date(other.end_time).getTime();
      return s1 < e2 && s2 < e1;
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <CalendarIcon className="w-6 h-6 text-blue-400" /> Smart Calendar
          </h1>
          <p className="text-gray-400 text-sm">Time-blocking, reminders, and conflict detection</p>
        </div>
        <button
          onClick={() => {
            const dateStr = format(selectedDate, "yyyy-MM-dd");
            setStartTime(`${dateStr}T09:00`);
            setEndTime(`${dateStr}T10:00`);
            setShowModal(true);
          }}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" /> New Event
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Grid */}
        <div className="lg:col-span-2 glass rounded-2xl border border-blue-900/20 p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold text-white">
              {format(currentMonth, "MMMM yyyy")}
            </h2>
            <div className="flex gap-2">
              <button
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-gray-300"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs text-gray-500 mb-2">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-2">
            {Array.from({ length: startOfMonth(currentMonth).getDay() }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {days.map((day) => {
              const dayEvents = events.filter((e) => isSameDay(new Date(e.start_time), day));
              const selected = isSameDay(day, selectedDate);
              const today = isToday(day);
              return (
                <button
                  key={day.toISOString()}
                  onClick={() => setSelectedDate(day)}
                  className={`p-2 rounded-xl min-h-[72px] flex flex-col items-start transition-all border ${
                    selected
                      ? "bg-blue-600/20 border-blue-500 text-white"
                      : today
                      ? "bg-cyan-900/10 border-cyan-500/40 text-cyan-300"
                      : "bg-white/2 border-transparent hover:border-blue-900/40 text-gray-300"
                  }`}
                >
                  <span className="text-xs font-medium">{format(day, "d")}</span>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {dayEvents.slice(0, 3).map((ev) => (
                      <div
                        key={ev.id}
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: ev.color }}
                        title={ev.title}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Schedule */}
        <div className="glass rounded-2xl border border-blue-900/20 p-6 flex flex-col">
          <h2 className="text-lg font-semibold text-white mb-1">
            {format(selectedDate, "EEEE, MMM d")}
          </h2>
          <p className="text-xs text-gray-500 mb-4">{selectedDayEvents.length} events scheduled</p>

          {loading ? (
            <div className="skeleton h-32 rounded-xl" />
          ) : selectedDayEvents.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
              <CalendarIcon className="w-10 h-10 text-gray-700 mb-2" />
              <p className="text-sm text-gray-500">No events on this day</p>
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto">
              {selectedDayEvents.map((ev) => {
                const conflict = hasConflict(ev);
                return (
                  <motion.div
                    key={ev.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className={`p-4 rounded-xl bg-white/5 border ${
                      conflict ? "border-red-500/50" : "border-blue-900/30"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: ev.color }} />
                        <h3 className="text-sm font-medium text-white">{ev.title}</h3>
                      </div>
                      <button onClick={() => deleteEvent(ev.id)} className="text-gray-500 hover:text-red-400">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="mt-2 space-y-1 text-xs text-gray-400">
                      <p className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {format(new Date(ev.start_time), "h:mm a")} - {format(new Date(ev.end_time), "h:mm a")}
                      </p>
                      {ev.location && (
                        <p className="flex items-center gap-1">
                          <MapPin className="w-3 h-3" /> {ev.location}
                        </p>
                      )}
                      {conflict && (
                        <p className="flex items-center gap-1 text-red-400 mt-1">
                          <AlertCircle className="w-3 h-3" /> Schedule conflict detected
                        </p>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Create Event Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#0A0F1E] border border-blue-900/40 rounded-2xl w-full max-w-md p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Create Event</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && (
              <div className="mb-3 p-3 bg-red-900/20 border border-red-700/30 rounded-lg text-red-400 text-xs">
                {error}
              </div>
            )}
            <form onSubmit={handleCreate} className="space-y-4">
              <input
                type="text"
                required
                placeholder="Event Title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-white/5 border border-blue-900/40 rounded-xl px-3 py-2.5 text-sm text-white"
              />
              <textarea
                placeholder="Description (optional)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={2}
                className="w-full bg-white/5 border border-blue-900/40 rounded-xl px-3 py-2.5 text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-400 block mb-1">Start</label>
                  <input
                    type="datetime-local"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full bg-white/5 border border-blue-900/40 rounded-xl px-2 py-2 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-400 block mb-1">End</label>
                  <input
                    type="datetime-local"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full bg-white/5 border border-blue-900/40 rounded-xl px-2 py-2 text-xs text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="bg-white/5 border border-blue-900/40 rounded-xl px-3 py-2 text-sm text-white"
                />
                <div className="flex items-center gap-2">
                  <select
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="flex-1 bg-[#060B18] border border-blue-900/40 rounded-xl px-2 py-2 text-sm text-white"
                  >
                    <option value="personal">Personal</option>
                    <option value="work">Work</option>
                    <option value="study">Study</option>
                    <option value="reminder">Reminder</option>
                  </select>
                  <input
                    type="color"
                    value={color}
                    onChange={(e) => setColor(e.target.value)}
                    className="w-9 h-9 rounded cursor-pointer bg-transparent border-0"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-medium text-sm"
              >
                Save Event
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
