"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import api, { Task, CalendarEvent } from "@/lib/api";
import {
  CheckSquare, Calendar, Brain, Zap, TrendingUp, Clock,
  Plus, ArrowRight, Bot, AlertTriangle, Star
} from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

export default function DashboardPage() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [briefing, setBriefing] = useState("");
  const [greeting, setGreeting] = useState("Good morning");
  const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0, overdue: 0, completion_rate: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      const [tasksData, statsData, eventsData] = await Promise.all([
        api.getTasks({ status: "pending" }),
        api.getTaskStats(),
        api.getEvents(new Date().toISOString(), new Date(Date.now() + 7 * 86400000).toISOString()),
      ]);
      setTasks(tasksData.slice(0, 5));
      setStats(statsData);
      setEvents(eventsData.slice(0, 3));

      // Get briefing
      const brief = await api.getDailyBriefing(tasksData.length, eventsData.length);
      setBriefing(brief.briefing);
      setGreeting(brief.greeting);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const hour = new Date().getHours();
  const timeEmoji = hour < 12 ? "🌅" : hour < 17 ? "☀️" : "🌙";

  const priorityColor = {
    urgent: "text-red-400 bg-red-900/20 border-red-700/30",
    high: "text-orange-400 bg-orange-900/20 border-orange-700/30",
    medium: "text-blue-400 bg-blue-900/20 border-blue-700/30",
    low: "text-gray-400 bg-gray-900/20 border-gray-700/30",
  };

  if (loading) {
    return (
      <div className="space-y-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-32 rounded-2xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header greeting */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-start justify-between"
      >
        <div>
          <h1 className="text-3xl font-bold text-white">
            {timeEmoji} {greeting}, {user?.name?.split(" ")[0]}!
          </h1>
          <p className="text-gray-400 mt-1">{format(new Date(), "EEEE, MMMM d, yyyy")}</p>
        </div>
        <div className="text-right">
          <div className="text-4xl font-bold gradient-text">{stats.completion_rate}%</div>
          <div className="text-sm text-gray-500">completion rate</div>
        </div>
      </motion.div>

      {/* AI Briefing */}
      {briefing && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="p-5 glass rounded-2xl border border-blue-700/20 flex gap-4"
        >
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center flex-shrink-0">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="text-xs text-blue-400 font-medium mb-1">AURA DAILY BRIEFING</div>
            <p className="text-gray-200 text-sm leading-relaxed">{briefing}</p>
          </div>
        </motion.div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Total Tasks", value: stats.total, icon: CheckSquare, color: "blue" },
          { label: "Completed", value: stats.completed, icon: Star, color: "green" },
          { label: "Pending", value: stats.pending, icon: Clock, color: "yellow" },
          { label: "Overdue", value: stats.overdue, icon: AlertTriangle, color: "red" },
        ].map(({ label, value, icon: Icon, color }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 + i * 0.05 }}
            className="p-5 glass rounded-2xl border border-blue-900/20"
          >
            <div className={`w-9 h-9 rounded-lg bg-${color}-600/20 flex items-center justify-center mb-3`}>
              <Icon className={`w-5 h-5 text-${color}-400`} />
            </div>
            <div className="text-2xl font-bold text-white">{value}</div>
            <div className="text-xs text-gray-500 mt-1">{label}</div>
          </motion.div>
        ))}
      </div>

      {/* Main content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending tasks */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="glass rounded-2xl border border-blue-900/20 overflow-hidden"
        >
          <div className="p-5 border-b border-blue-900/20 flex items-center justify-between">
            <h2 className="font-semibold text-white flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-blue-400" /> Pending Tasks
            </h2>
            <Link href="/tasks" className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-blue-900/10">
            {tasks.length === 0 ? (
              <div className="p-8 text-center">
                <CheckSquare className="w-10 h-10 text-gray-700 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No pending tasks!</p>
                <Link href="/tasks" className="text-blue-400 text-sm mt-2 inline-block">
                  Add a task
                </Link>
              </div>
            ) : (
              tasks.map((task) => (
                <div key={task.id} className="p-4 hover:bg-white/2 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="w-4 h-4 rounded border border-blue-700/50 mt-0.5 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-white font-medium truncate">{task.title}</p>
                      {task.due_date && (
                        <p className="text-xs text-gray-500 mt-0.5">
                          Due {format(new Date(task.due_date), "MMM d")}
                        </p>
                      )}
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full border flex-shrink-0 ${priorityColor[task.priority] || priorityColor.medium}`}>
                      {task.priority}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="p-3 border-t border-blue-900/20">
            <Link href="/tasks">
              <button className="w-full flex items-center justify-center gap-2 py-2 text-sm text-blue-400 hover:text-blue-300 transition-colors">
                <Plus className="w-4 h-4" /> Add new task
              </button>
            </Link>
          </div>
        </motion.div>

        {/* Upcoming events */}
        <motion.div
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="glass rounded-2xl border border-blue-900/20 overflow-hidden"
        >
          <div className="p-5 border-b border-blue-900/20 flex items-center justify-between">
            <h2 className="font-semibold text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-blue-400" /> Upcoming Events
            </h2>
            <Link href="/calendar" className="text-blue-400 hover:text-blue-300 text-sm flex items-center gap-1">
              View all <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
          <div className="divide-y divide-blue-900/10">
            {events.length === 0 ? (
              <div className="p-8 text-center">
                <Calendar className="w-10 h-10 text-gray-700 mx-auto mb-2" />
                <p className="text-gray-500 text-sm">No upcoming events</p>
                <Link href="/calendar" className="text-blue-400 text-sm mt-2 inline-block">
                  Add event
                </Link>
              </div>
            ) : (
              events.map((event) => (
                <div key={event.id} className="p-4">
                  <div className="flex items-start gap-3">
                    <div
                      className="w-3 h-3 rounded-full mt-1 flex-shrink-0"
                      style={{ backgroundColor: event.color }}
                    />
                    <div>
                      <p className="text-sm text-white font-medium">{event.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {format(new Date(event.start_time), "MMM d, h:mm a")} —{" "}
                        {format(new Date(event.end_time), "h:mm a")}
                      </p>
                      {event.location && (
                        <p className="text-xs text-gray-600 mt-0.5">📍 {event.location}</p>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </motion.div>
      </div>

      {/* Quick actions */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-3"
      >
        {[
          { href: "/chat", label: "Ask AURA", icon: Bot, color: "from-blue-600 to-blue-500" },
          { href: "/tasks", label: "New Task", icon: Plus, color: "from-green-700 to-green-600" },
          { href: "/calendar", label: "New Event", icon: Calendar, color: "from-purple-700 to-purple-600" },
          { href: "/knowledge", label: "Upload Doc", icon: Zap, color: "from-orange-700 to-orange-600" },
        ].map(({ href, label, icon: Icon, color }) => (
          <Link key={href} href={href}>
            <motion.div
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className={`p-4 bg-gradient-to-br ${color} rounded-xl cursor-pointer flex items-center gap-3`}
            >
              <Icon className="w-5 h-5 text-white" />
              <span className="text-white font-medium text-sm">{label}</span>
            </motion.div>
          </Link>
        ))}
      </motion.div>
    </div>
  );
}
