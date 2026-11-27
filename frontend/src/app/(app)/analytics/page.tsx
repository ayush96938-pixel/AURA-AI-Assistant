"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import api, { AnalyticsData } from "@/lib/api";
import { BarChart3, TrendingUp, CheckCircle, Clock, AlertTriangle, MessageSquare } from "lucide-react";
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip,
  PieChart, Pie, Cell
} from "recharts";

const COLORS = ["#3B82F6", "#06B6D4", "#8B5CF6", "#F59E0B", "#EF4444"];

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getAnalytics()
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-32 rounded-2xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="skeleton h-72 rounded-2xl" />
          <div className="skeleton h-72 rounded-2xl" />
        </div>
      </div>
    );
  }

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-blue-400" /> Productivity Analytics
        </h1>
        <p className="text-gray-400 text-sm">Real-time insights computed from your actual tasks and AI activity</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: "Productivity Score", value: `${summary?.productivity_score ?? 0}/100`, icon: TrendingUp, color: "text-cyan-400" },
          { label: "Completion Rate", value: `${summary?.completion_rate ?? 0}%`, icon: CheckCircle, color: "text-green-400" },
          { label: "Pending Tasks", value: summary?.pending_tasks ?? 0, icon: Clock, color: "text-blue-400" },
          { label: "AI Conversations", value: summary?.ai_conversations ?? 0, icon: MessageSquare, color: "text-purple-400" },
        ].map(({ label, value, icon: Icon, color }) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass p-5 rounded-2xl border border-blue-900/20"
          >
            <Icon className={`w-5 h-5 ${color} mb-2`} />
            <div className="text-2xl font-bold text-white">{value}</div>
            <div className="text-xs text-gray-500 mt-1">{label}</div>
          </motion.div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass p-6 rounded-2xl border border-blue-900/20">
          <h2 className="text-base font-semibold text-white mb-4">7-Day Task Completion</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.daily_completion || []}>
                <XAxis dataKey="date" stroke="#64748b" fontSize={12} />
                <YAxis stroke="#64748b" fontSize={12} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0A0F1E", border: "1px solid #1e3a8a", borderRadius: 12 }}
                />
                <Bar dataKey="completed" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass p-6 rounded-2xl border border-blue-900/20">
          <h2 className="text-base font-semibold text-white mb-4">Tasks by Priority</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data?.priority_distribution || []}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {(data?.priority_distribution || []).map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: "#0A0F1E", border: "1px solid #1e3a8a", borderRadius: 12 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {summary && summary.overdue_tasks > 0 && (
        <div className="p-4 rounded-2xl bg-red-900/15 border border-red-700/30 flex items-center gap-3 text-red-300 text-sm">
          <AlertTriangle className="w-5 h-5 flex-shrink-0" />
          You currently have {summary.overdue_tasks} overdue task(s). Ask AURA in the AI Assistant to help reschedule them.
        </div>
      )}
    </div>
  );
}
