"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import api, { AdminAnalytics, AdminUserRecord } from "@/lib/api";
import {
  Shield, Users, CheckSquare, MessageSquare, FileText,
  Activity, Search, Flame, Zap, CheckCircle2, Clock, AlertTriangle, Key
} from "lucide-react";
import { format } from "date-fns";

export default function AdminPage() {
  const { user } = useAuth();
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterRole, setFilterRole] = useState("all");

  useEffect(() => {
    loadData();
  }, []);

  const loadData = () => {
    setLoading(true);
    api.getAdminAnalytics()
      .then(setData)
      .catch((err) => setError(err.message || "Access denied"))
      .finally(() => setLoading(false));
  };

  if (!user?.is_admin) {
    return (
      <div className="glass p-12 rounded-3xl border border-red-800/30 text-center max-w-xl mx-auto my-12 shadow-2xl">
        <Shield className="w-16 h-16 text-red-400 mx-auto mb-4 animate-pulse" />
        <h2 className="text-2xl font-bold text-white">Superadmin Access Required</h2>
        <p className="text-gray-400 text-sm mt-2 leading-relaxed">
          This portal is restricted to authorized administrative users only (<span className="text-purple-400 font-mono">Aurafarmer</span>).
        </p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="skeleton h-12 w-64 rounded-xl" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="skeleton h-28 rounded-2xl" />
          ))}
        </div>
        <div className="skeleton h-96 rounded-2xl" />
      </div>
    );
  }

  if (error) return <div className="text-red-400 p-6 glass rounded-2xl border border-red-800/30">{error}</div>;

  const stats = data?.stats;

  const filteredUsers = (data?.recent_users || []).filter((u: AdminUserRecord) => {
    const matchesSearch =
      u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      u.id.toString().includes(searchTerm);
    const matchesRole = filterRole === "all" || u.role === filterRole;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-300 text-xs font-bold uppercase tracking-wider mb-2">
            <Key className="w-3.5 h-3.5" /> Superadmin Control Center
          </div>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            System Administration
          </h1>
          <p className="text-gray-400 text-sm mt-1">
            Logged in as <strong className="text-purple-300">{user.name}</strong> · Full access to user logins, task analytics & system lore
          </p>
        </div>
        <button
          onClick={loadData}
          className="px-4 py-2 bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/30 text-purple-200 text-sm font-semibold rounded-xl transition-all self-start md:self-auto"
        >
          🔄 Refresh Metrics
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="glass p-5 rounded-2xl border border-purple-900/30 shadow-lg">
          <div className="flex items-center justify-between text-purple-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Total Users</span>
            <Users className="w-5 h-5" />
          </div>
          <div className="text-3xl font-black text-white">{stats?.total_users ?? 0}</div>
          <div className="text-xs text-purple-400 mt-1 flex items-center gap-1">
            <Activity className="w-3.5 h-3.5" /> {stats?.active_users ?? 0} active in last 30d
          </div>
        </div>

        <div className="glass p-5 rounded-2xl border border-blue-900/30 shadow-lg">
          <div className="flex items-center justify-between text-blue-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">System Tasks</span>
            <CheckSquare className="w-5 h-5" />
          </div>
          <div className="text-3xl font-black text-white">{stats?.total_tasks ?? 0}</div>
          <div className="text-xs text-blue-400 mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> {stats?.total_completed_tasks ?? 0} completed ({stats?.overall_completion_rate ?? 0}%)
          </div>
        </div>

        <div className="glass p-5 rounded-2xl border border-cyan-900/30 shadow-lg">
          <div className="flex items-center justify-between text-cyan-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">AI Conversations</span>
            <MessageSquare className="w-5 h-5" />
          </div>
          <div className="text-3xl font-black text-white">{stats?.total_conversations ?? 0}</div>
          <div className="text-xs text-cyan-400 mt-1 flex items-center gap-1">
            <Zap className="w-3.5 h-3.5" /> Routed via Multi-Agent pipeline
          </div>
        </div>

        <div className="glass p-5 rounded-2xl border border-orange-900/30 shadow-lg">
          <div className="flex items-center justify-between text-orange-400 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">Knowledge & RAG</span>
            <FileText className="w-5 h-5" />
          </div>
          <div className="text-3xl font-black text-white">{stats?.total_documents ?? 0}</div>
          <div className="text-xs text-orange-400 mt-1 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" /> {stats?.total_memories ?? 0} memories indexed
          </div>
        </div>
      </div>

      {/* User Records Table */}
      <div className="glass rounded-3xl border border-blue-900/30 overflow-hidden shadow-2xl">
        {/* Table Controls */}
        <div className="p-6 border-b border-blue-900/30 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-950/40">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              User Credentials, Logins & Task Performance
            </h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Live breakdown of all registered accounts, recent logins, and execution performance
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search user or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 pr-4 py-2 bg-slate-900/80 border border-blue-800/40 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500 w-48 md:w-64"
              />
            </div>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="px-3 py-2 bg-slate-900/80 border border-blue-800/40 rounded-xl text-sm text-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Roles</option>
              <option value="admin">Admins</option>
              <option value="user">Users</option>
            </select>
          </div>
        </div>

        {/* Responsive Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-400 uppercase tracking-wider bg-slate-900/60 border-b border-blue-900/20">
              <tr>
                <th className="px-6 py-4">User Details</th>
                <th className="px-6 py-4">Role & Auth</th>
                <th className="px-6 py-4">Last Active</th>
                <th className="px-6 py-4">Task Performance</th>
                <th className="px-6 py-4">Aura Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-900/10">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                    No users matching criteria.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((u: AdminUserRecord) => (
                  <tr key={u.id} className="hover:bg-blue-600/5 transition-colors">
                    {/* User Details */}
                    <td className="px-6 py-4">
                      <div className="font-semibold text-white flex items-center gap-2">
                        <span>{u.name}</span>
                        {u.is_admin && (
                          <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40">
                            Superadmin
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-400 font-mono mt-0.5">{u.email}</div>
                      <div className="text-[11px] text-gray-500 mt-1">ID: #{u.id}</div>
                    </td>

                    {/* Role & Auth Method */}
                    <td className="px-6 py-4">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-900/80 border border-slate-700/40 text-gray-300">
                        <span>{u.auth_provider === "google" ? "🌐 Google OAuth" : "🔑 Email/Password"}</span>
                      </div>
                      <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-1">
                        Status: <span className={u.is_active ? "text-emerald-400 font-medium" : "text-red-400 font-medium"}>
                          {u.is_active ? "Active" : "Suspended"}
                        </span>
                      </div>
                    </td>

                    {/* Last Login & Join Date */}
                    <td className="px-6 py-4">
                      <div className="text-xs text-gray-300 flex items-center gap-1 font-medium">
                        <Clock className="w-3.5 h-3.5 text-blue-400" />
                        {u.last_login ? format(new Date(u.last_login), "MMM d, h:mm a") : "Never"}
                      </div>
                      <div className="text-[11px] text-gray-500 mt-1">
                        Joined {u.created_at ? format(new Date(u.created_at), "MMM d, yyyy") : "—"}
                      </div>
                    </td>

                    {/* Task Performance */}
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-24 bg-slate-800 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-cyan-400 h-2 rounded-full transition-all"
                            style={{ width: `${Math.min(100, u.task_stats?.completion_rate || 0)}%` }}
                          />
                        </div>
                        <span className="text-xs font-bold text-white">
                          {u.task_stats?.completion_rate ?? 0}%
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-400 mt-1 flex items-center gap-2">
                        <span className="text-emerald-400 font-semibold">{u.task_stats?.completed ?? 0} done</span>
                        <span>·</span>
                        <span className="text-amber-400 font-semibold">{u.task_stats?.pending ?? 0} pending</span>
                        {u.task_stats?.urgent > 0 && (
                          <>
                            <span>·</span>
                            <span className="text-red-400 font-bold flex items-center gap-0.5">
                              <AlertTriangle className="w-3 h-3" /> {u.task_stats.urgent} urgent
                            </span>
                          </>
                        )}
                      </div>
                    </td>

                    {/* Aura Score */}
                    <td className="px-6 py-4">
                      <div className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-gradient-to-r from-orange-500/20 to-red-500/20 border border-orange-500/30 text-orange-400 font-bold text-xs">
                        <Flame className="w-3.5 h-3.5" />
                        <span>+{u.activity?.aura_score?.toLocaleString() || 500}</span>
                      </div>
                      <div className="text-[11px] text-gray-500 mt-1">
                        {u.activity?.ai_conversations || 0} chats · {u.activity?.documents_uploaded || 0} docs
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
