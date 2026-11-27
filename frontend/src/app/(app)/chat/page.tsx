"use client";
import ChatInterface from "@/components/ChatInterface";

export default function ChatPage() {
  return (
    <div className="h-[calc(100vh-3rem)]">
      <div className="mb-4">
        <h1 className="text-2xl font-bold text-white">AI Assistant</h1>
        <p className="text-gray-400 text-sm">Talk to AURA — your autonomous AI assistant</p>
      </div>
      <div className="h-[calc(100%-4rem)]">
        <ChatInterface />
      </div>
    </div>
  );
}
