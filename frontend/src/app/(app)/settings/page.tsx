"use client";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import api from "@/lib/api";
import { Settings, User, Check, Shield } from "lucide-react";

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || "");
  const [studyPref, setStudyPref] = useState("morning");
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [saved, setSaved] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await api.updateProfile({
      name,
      preferences: { study_time: studyPref, voice_enabled: voiceEnabled },
    });
    await refreshUser();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Settings className="w-6 h-6 text-blue-400" /> Settings & Preferences
        </h1>
        <p className="text-gray-400 text-sm">Customize your AURA profile and assistant behavior</p>
      </div>

      <form onSubmit={handleSave} className="glass p-6 rounded-2xl border border-blue-900/20 space-y-5">
        <div className="flex items-center gap-4 pb-4 border-b border-blue-900/20">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center text-xl font-bold text-white">
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-white">{user?.name}</p>
            <p className="text-sm text-gray-400">{user?.email}</p>
            <span className="inline-flex items-center gap-1 text-xs text-blue-400 mt-1">
              <Shield className="w-3 h-3" /> Role: {user?.role}
            </span>
          </div>
        </div>

        <div>
          <label className="text-xs text-gray-400 block mb-1">Display Name</label>
          <div className="relative">
            <User className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full bg-white/5 border border-blue-900/40 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white"
            />
          </div>
        </div>

        <div>
          <label className="text-xs text-gray-400 block mb-1">Preferred Focus / Study Time</label>
          <select
            value={studyPref}
            onChange={(e) => setStudyPref(e.target.value)}
            className="w-full bg-[#060B18] border border-blue-900/40 rounded-xl px-3 py-2.5 text-sm text-white"
          >
            <option value="morning">Morning (6 AM - 12 PM)</option>
            <option value="afternoon">Afternoon (12 PM - 5 PM)</option>
            <option value="evening">Evening (5 PM - 10 PM)</option>
            <option value="night">Late Night (10 PM+)</option>
          </select>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div>
            <p className="text-sm font-medium text-white">Voice Responses (TTS)</p>
            <p className="text-xs text-gray-500">Automatically speak short AI responses</p>
          </div>
          <input
            type="checkbox"
            checked={voiceEnabled}
            onChange={(e) => setVoiceEnabled(e.target.checked)}
            className="w-5 h-5"
          />
        </div>

        <button
          type="submit"
          className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium flex items-center gap-2"
        >
          {saved ? <><Check className="w-4 h-4" /> Saved!</> : "Save Preferences"}
        </button>
      </form>
    </div>
  );
}
