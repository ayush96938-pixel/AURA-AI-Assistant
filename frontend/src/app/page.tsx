"use client";
import { motion } from "framer-motion";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import AuraLogo from "@/components/AuraLogo";
import { Zap, Brain, CheckSquare, Calendar, Mic, FileText, ArrowRight, Shield } from "lucide-react";

const features = [
  { icon: Brain, title: "AI Conversations", desc: "Natural language AI with context-aware responses and long-term memory" },
  { icon: CheckSquare, title: "Smart Tasks", desc: "AI-prioritized task management with deadline detection and auto-scheduling" },
  { icon: Calendar, title: "Intelligent Calendar", desc: "Smart scheduling with conflict detection and AI-suggested time blocks" },
  { icon: Mic, title: "Voice Interface", desc: "Hands-free voice commands with speech recognition and text-to-speech" },
  { icon: FileText, title: "Knowledge Base", desc: "Upload documents and ask AI questions with RAG-powered retrieval" },
  { icon: Shield, title: "Secure & Private", desc: "Your data stays private with role-based access and secure authentication" },
];

export default function LandingPage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) router.push("/dashboard");
  }, [user, loading, router]);

  return (
    <main className="min-h-screen bg-[#060B18] relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-1/4 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-1/4 w-80 h-80 bg-cyan-600/8 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-blue-900/5 rounded-full blur-3xl" />
      </div>

      {/* Navbar */}
      <nav className="relative z-10 flex items-center justify-between px-8 py-5 border-b border-blue-900/20">
        <Link href="/" className="hover:opacity-90 transition-opacity">
          <AuraLogo size="md" />
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/login" className="text-gray-400 hover:text-white transition-colors text-sm">
            Sign in
          </Link>
          <Link
            href="/register"
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm rounded-lg transition-colors"
          >
            Get Started
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 max-w-6xl mx-auto px-8 pt-24 pb-20 text-center">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-orange-500/20 via-blue-900/30 to-purple-900/30 border border-orange-500/30 rounded-full text-orange-300 text-sm mb-8 font-medium shadow-lg shadow-orange-500/10">
            <span className="text-base">🔥</span>
            <span>+1,000,000 Aura · Powered by Gemini AI · No Cap Productivity</span>
          </div>
          <h1 className="text-6xl md:text-8xl font-black mb-6 leading-tight tracking-tight">
            Infinite
            <br />
            <span className="gradient-text">Life Assistant Aura</span>
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-4 leading-relaxed font-normal">
            Locked in with maximum aura. AURA autonomously organizes your schedule, cleans your chaos, 
            remembers everything, and executes tasks while you stay chill. 100% rizz, 0% brain rot.
          </p>
          <div className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-gradient-to-r from-blue-600/30 via-cyan-500/20 to-purple-600/30 border border-cyan-400/50 shadow-lg shadow-cyan-500/20 mb-10">
            <span className="text-sm font-bold tracking-wide text-white">
              ✨ Made by <span className="bg-gradient-to-r from-cyan-300 to-blue-400 bg-clip-text text-transparent font-black">Ayush</span>
            </span>
          </div>
          <div className="flex items-center justify-center gap-4">
            <Link
              href="/register"
              className="flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-cyan-500 text-white font-semibold rounded-xl transition-all transform hover:scale-105 glow-blue"
            >
              Get Started Free
              <ArrowRight className="w-5 h-5" />
            </Link>
            <Link
              href="/login"
              className="px-8 py-4 border border-blue-800/50 text-gray-300 hover:text-white hover:border-blue-600 rounded-xl transition-all"
            >
              Sign In
            </Link>
          </div>
        </motion.div>

        {/* Animated orb */}
        <motion.div
          animate={{ y: [0, -15, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          className="mt-20 relative mx-auto w-48 h-48"
        >
          <div className="absolute inset-0 rounded-full bg-gradient-to-br from-blue-500/30 to-cyan-400/20 blur-2xl" />
          <div className="relative w-full h-full rounded-full bg-gradient-to-br from-blue-600/40 to-cyan-500/30 border border-blue-500/30 flex items-center justify-center backdrop-blur-sm">
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center">
              <Zap className="w-10 h-10 text-white" />
            </div>
          </div>
          {/* Orbiting particles */}
          {[0, 60, 120, 180, 240, 300].map((deg, i) => (
            <motion.div
              key={i}
              animate={{ rotate: 360 }}
              transition={{ duration: 8, repeat: Infinity, ease: "linear", delay: i * 0.2 }}
              className="absolute inset-0"
              style={{ transformOrigin: "center" }}
            >
              <div
                className="absolute w-2 h-2 rounded-full bg-blue-400"
                style={{
                  top: "50%",
                  left: "50%",
                  transform: `rotate(${deg}deg) translateX(90px) translateY(-50%)`,
                }}
              />
            </motion.div>
          ))}
        </motion.div>
      </section>

      {/* Features */}
      <section className="relative z-10 max-w-6xl mx-auto px-8 pb-24">
        <h2 className="text-3xl font-bold text-center mb-4 text-white">
          Everything you need, powered by AI
        </h2>
        <p className="text-gray-400 text-center mb-12">
          A complete intelligent OS for your personal and professional life
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map(({ icon: Icon, title, desc }, i) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              viewport={{ once: true }}
              className="p-6 glass rounded-2xl hover:border-blue-600/30 transition-all group"
            >
              <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-600/30 flex items-center justify-center mb-4 group-hover:bg-blue-600/30 transition-colors">
                <Icon className="w-6 h-6 text-blue-400" />
              </div>
              <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
              <p className="text-gray-400 text-sm leading-relaxed">{desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative z-10 max-w-3xl mx-auto px-8 pb-24 text-center">
        <div className="p-10 glass rounded-3xl border border-blue-700/20">
          <h2 className="text-3xl font-bold mb-4">Ready to meet AURA?</h2>
          <p className="text-gray-400 mb-8">
            Join and experience the future of personal AI assistance.
          </p>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 px-8 py-4 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-semibold rounded-xl hover:scale-105 transition-transform glow-blue"
          >
            Start for Free <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-blue-900/20 py-8 text-center text-gray-500 text-sm">
        <p>AURA — Built by <span className="text-blue-400">Ayush Singh</span> · BTech CS Final Year Project</p>
      </footer>
    </main>
  );
}
