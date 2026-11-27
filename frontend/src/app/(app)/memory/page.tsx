"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import api, { Memory } from "@/lib/api";
import { Brain, Plus, Trash2, Search, Sparkles, X } from "lucide-react";

export default function MemoryPage() {
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showModal, setShowModal] = useState(false);

  const [content, setContent] = useState("");
  const [category, setCategory] = useState("preference");
  const [importance, setImportance] = useState(0.8);

  useEffect(() => {
    loadMemories();
  }, [categoryFilter]);

  const loadMemories = async () => {
    setLoading(true);
    try {
      const data = await api.getMemories(categoryFilter || undefined);
      setMemories(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    await api.createMemory({ content: content.trim(), category, importance });
    setContent("");
    setShowModal(false);
    loadMemories();
  };

  const handleDelete = async (id: number) => {
    await api.deleteMemory(id);
    loadMemories();
  };

  const filtered = memories.filter((m) =>
    !searchQuery || m.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const catColors: Record<string, string> = {
    preference: "bg-blue-500/20 text-blue-300 border-blue-500/30",
    goal: "bg-green-500/20 text-green-300 border-green-500/30",
    note: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
    context: "bg-purple-500/20 text-purple-300 border-purple-500/30",
    fact: "bg-cyan-500/20 text-cyan-300 border-cyan-500/30",
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Brain className="w-6 h-6 text-blue-400" /> Long-Term AI Memory
          </h1>
          <p className="text-gray-400 text-sm">View, manage, and control what AURA remembers about you</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium"
        >
          <Plus className="w-4 h-4" /> Add Memory
        </button>
      </div>

      {/* Filter bar */}
      <div className="flex flex-wrap gap-3 glass p-4 rounded-2xl border border-blue-900/20">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter stored memories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-blue-900/30 rounded-lg pl-9 pr-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="bg-[#0A0F1E] border border-blue-900/30 rounded-lg px-3 py-2 text-sm text-gray-300"
        >
          <option value="">All Categories</option>
          <option value="preference">Preferences</option>
          <option value="goal">Goals</option>
          <option value="note">Notes</option>
          <option value="context">Work/Study Context</option>
          <option value="fact">Facts</option>
        </select>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-28 rounded-2xl" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="glass rounded-2xl p-12 text-center border border-blue-900/20">
          <Sparkles className="w-12 h-12 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-400">No memories stored yet. Tell AURA something to remember or add one manually.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((mem) => (
            <motion.div
              key={mem.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="glass p-5 rounded-2xl border border-blue-900/20 flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <p className="text-sm text-gray-200 leading-relaxed">{mem.content}</p>
                <button
                  onClick={() => handleDelete(mem.id)}
                  className="text-gray-500 hover:text-red-400 flex-shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className={`px-2.5 py-0.5 rounded-full border ${catColors[mem.category] || "bg-gray-500/20 text-gray-300"}`}>
                  {mem.category}
                </span>
                <span className="text-gray-500">
                  Importance: {Math.round(mem.importance * 100)}%
                </span>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-[#0A0F1E] border border-blue-900/40 rounded-2xl w-full max-w-md p-6"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-white">Store New Memory</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <textarea
                required
                rows={3}
                placeholder="e.g., I prefer studying Machine Learning in the morning between 7 AM and 10 AM."
                value={content}
                onChange={(e) => setContent(e.target.value)}
                className="w-full bg-white/5 border border-blue-900/40 rounded-xl px-3 py-2.5 text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-400 block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#060B18] border border-blue-900/40 rounded-xl px-3 py-2 text-sm text-white"
                  >
                    <option value="preference">Preference</option>
                    <option value="goal">Goal</option>
                    <option value="note">Note</option>
                    <option value="context">Context</option>
                    <option value="fact">Fact</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs text-gray-400 block mb-1">Importance ({Math.round(importance * 100)}%)</label>
                  <input
                    type="range"
                    min="0.1"
                    max="1.0"
                    step="0.1"
                    value={importance}
                    onChange={(e) => setImportance(parseFloat(e.target.value))}
                    className="w-full mt-2"
                  />
                </div>
              </div>
              <button type="submit" className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl font-medium text-sm">
                Save Memory
              </button>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
}
