"use client";
import { useEffect, useState, ReactNode } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import { Loader2, Menu } from "lucide-react";
import AuraLogo from "@/components/AuraLogo";

export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.push("/login");
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#060B18] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-10 h-10 text-blue-400 animate-spin mx-auto mb-3" />
          <p className="text-gray-400">Loading AURA...</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  return (
    <div className="flex h-screen bg-[#060B18] overflow-hidden">
      {/* Sidebar Component with mobile open state */}
      <Sidebar mobileOpen={mobileNavOpen} setMobileOpen={setMobileNavOpen} />

      {/* Main Content Container */}
      <div className="flex-1 flex flex-col min-w-0 md:ml-60 transition-all duration-300 h-screen overflow-hidden">
        {/* Mobile Top App Bar */}
        <header className="md:hidden flex items-center justify-between px-4 py-3 bg-[#0A0F1E]/90 backdrop-blur-md border-b border-blue-900/30 flex-shrink-0 z-30">
          <AuraLogo size="sm" showText={true} />
          <button
            onClick={() => setMobileNavOpen(true)}
            className="p-2 rounded-xl bg-blue-950/60 border border-blue-800/40 text-blue-300 hover:text-white transition-colors"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
        </header>

        {/* Scrollable Main Area */}
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          <div className="p-4 md:p-6 max-w-7xl mx-auto w-full">{children}</div>
        </main>
      </div>
    </div>
  );
}
