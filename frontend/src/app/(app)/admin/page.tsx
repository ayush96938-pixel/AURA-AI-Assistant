"use client";
import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import api, { AdminAnalytics } from "@/lib/api";
import { Shield, Users, CheckSquare, MessageSquare, FileText, Activity } from "lucide-react";
import { format } from "date-fns";

export default function AdminPage() {
  const { user } = useAuth();
  const [data, setData] = useState<AdminAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getAdminAnalytics()
      .then(setData)
      .catch((err) => setError(err.message || "Access denied"))
      .finally(() => setLoading(false));
  }, []);

  if (!user?.is_admin) {
    return (
      <div className="glass p-12 rounded-2xl border border-red-800/30 text-center">
        <Shield className="w-12 h-12 text-red-400 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-white">Admin Access Required</h2>
        <p className="text-gray-400 text-sm mt-1">You do not have permission to view system administration.</p>
      </div>
    );
  }

  if (loading) return <div className="skeleton h-64 rounded-2xl" />;
  if (error) return <div className="text-red-400 p-6">{error}</div>;

  const stats = data?.stats;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Shield className="w-6 h-6 text-purple-400" /> System Administration
        </h1>
        <p className="text-gray-400 text-sm">Live database metrics, user activity, and system health</p>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {[
          { label: "Total Users", value: stats?.total_users ?? 0, icon: Users },
          { label: "Active (30d)", value: stats?.active_users ?? 0, icon: Activity },
          { label: "Total Tasks", value: stats?.total_tasks ?? 0, icon: CheckSquare },
          { label: "Conversations", value: stats?.total_conversations ?? 0, icon: MessageSquare },
          { label: "Documents", value: stats?.total_documents ?? 0, icon: FileText },
        ].map(({ label, value, icon: Icon }) => (
          <div key={label} className="glass p-4 rounded-2xl border border-purple-900/20">
            <Icon className="w-5 h-5 text-purple-400 mb-2" />
            <div className="text-2xl font-bold text-white">{value}</div>
            <div className="text-xs text-gray-500">{label}</div>
          </div>
        ))}
      </div>

      <div className="glass rounded-2xl border border-blue-900/20 overflow-hidden">
        <div className="p-5 border-b border-blue-900/20">
          <h2 className="font-semibold text-white">Registered Users</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-400 border-b border-blue-900/20">
              <tr>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Role</th>
                <th className="px-5 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-900/10">
              {data?.recent_users.map((u) => (
                <tr key={u.id} className="hover:bg-white/2">
                  <td className="px-5 py-3 text-white font-medium">{u.name}</td>
                  <td className="px-5 py-3 text-gray-400">{u.email}</td>
                  <td className="px-5 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${u.role === "admin" ? "bg-purple-500/20 text-purple-300" : "bg-blue-500/20 text-blue-300"}`}>
                      {u.role}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-gray-500">
                    {u.created_at ? format(new Date(u.created_at), "MMM d, yyyy") : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
