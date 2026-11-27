import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/contexts/AuthContext";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "AURA — Autonomous AI Life Assistant",
  description: "Your intelligent personal AI assistant. Manage tasks, calendar, memory, and more with cutting-edge AI.",
  keywords: ["AI assistant", "productivity", "task management", "AURA"],
  authors: [{ name: "Ayush Singh" }],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-[#060B18] text-white antialiased`}>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
