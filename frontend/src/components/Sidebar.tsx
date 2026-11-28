"use client";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  LayoutDashboard, MessageSquare, CheckSquare, Calendar,
  Brain, FileText, BarChart3, Settings, Shield, LogOut, Menu, X
} from "lucide-react";
import { useState } from "react";
import AuraLogo from "@/components/AuraLogo";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/chat", label: "AI Assistant", icon: MessageSquare },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/memory", label: "Memory", icon: Brain },
  { href: "/knowledge", label: "Knowledge Base", icon: FileText },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

interface SidebarProps {
  mobileOpen?: boolean;
  setMobileOpen?: (open: boolean) => void;
}

export default function Sidebar({ mobileOpen = false, setMobileOpen }: SidebarProps) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  const closeMobile = () => {
    if (setMobileOpen) setMobileOpen(false);
  };

  const navContent = (isMobileView: boolean = false) => (
    <div className="flex flex-col h-full bg-[#0A0F1E] border-r border-blue-900/30">
      {/* Logo header */}
      <div className="flex items-center justify-between p-4 border-b border-blue-900/30 flex-shrink-0">
        <Link href="/dashboard" onClick={closeMobile}>
          <AuraLogo size="sm" showText={isMobileView || !collapsed} />
        </Link>
        {isMobileView ? (
          <button
            onClick={closeMobile}
            className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        ) : (
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="text-blue-400 hover:text-white transition-colors p-1 rounded"
          >
            {collapsed ? <Menu className="w-4 h-4" /> : <X className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Nav links */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(href + "/");
          return (
            <Link key={href} href={href} onClick={closeMobile}>
              <div
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer ${
                  active
                    ? "bg-blue-600/20 text-blue-400 border border-blue-600/30 font-semibold"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {(isMobileView || !collapsed) && (
                  <span className="text-sm">{label}</span>
                )}
                {active && (isMobileView || !collapsed) && (
                  <div className="ml-auto w-1.5 h-1.5 rounded-full bg-blue-400" />
                )}
              </div>
            </Link>
          );
        })}

        {/* Admin link */}
        {user?.is_admin && (
          <Link href="/admin" onClick={closeMobile}>
            <div
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all cursor-pointer ${
                pathname === "/admin"
                  ? "bg-purple-600/20 text-purple-400 border border-purple-600/30 font-semibold"
                  : "text-purple-300/80 hover:text-purple-200 hover:bg-purple-900/20"
              }`}
            >
              <Shield className="w-5 h-5 flex-shrink-0 text-purple-400" />
              {(isMobileView || !collapsed) && <span className="text-sm">Admin Portal</span>}
            </div>
          </Link>
        )}
      </nav>

      {/* User profile footer */}
      <div className="p-3 border-t border-blue-900/30 flex-shrink-0">
        <div className={`flex items-center ${(isMobileView || !collapsed) ? "gap-3" : "justify-center"} p-2`}>
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center flex-shrink-0 overflow-hidden ring-1 ring-blue-500/40">
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-xs font-bold text-white">
                {user?.name?.charAt(0).toUpperCase()}
              </span>
            )}
          </div>
          {(isMobileView || !collapsed) && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{user?.name}</p>
              <p className="text-xs text-gray-500 truncate">{user?.email}</p>
            </div>
          )}
        </div>
        <button
          onClick={logout}
          className={`mt-1 flex items-center gap-2 w-full px-3 py-2 rounded-xl text-red-400 hover:bg-red-900/20 transition-colors text-sm font-medium ${
            (isMobileView || !collapsed) ? "" : "justify-center"
          }`}
        >
          <LogOut className="w-4 h-4 flex-shrink-0" />
          {(isMobileView || !collapsed) && <span>Sign out</span>}
        </button>
        {(isMobileView || !collapsed) && (
          <div className="mt-3 pt-3 border-t border-blue-900/30 flex justify-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gradient-to-r from-blue-600/30 to-cyan-500/30 border border-cyan-400/40">
              <span className="text-xs font-bold text-white">
                ✨ Made by <span className="text-cyan-300 font-black">Ayush</span>
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside
        style={{ width: collapsed ? 72 : 240 }}
        className="hidden md:flex h-screen flex-col overflow-hidden fixed left-0 top-0 z-40 transition-all duration-300"
      >
        {navContent(false)}
      </aside>

      {/* Mobile Backdrop & Slide-Over Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="md:hidden fixed inset-0 z-50 flex">
            {/* Dark blur backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeMobile}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />

            {/* Slide-over menu panel */}
            <motion.div
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 250 }}
              className="relative w-72 max-w-[85vw] h-full shadow-2xl z-10"
            >
              {navContent(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
