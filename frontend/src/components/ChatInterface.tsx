"use client";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Send, Mic, MicOff, Bot, User, Loader2, Trash2, Plus, Volume2 } from "lucide-react";
import api, { Conversation } from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import ReactMarkdown from "react-markdown";

interface ISpeechRecognitionEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface ISpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onresult: ((e: ISpeechRecognitionEvent) => void) | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
  start: () => void;
  stop: () => void;
}

interface Message {
  role: "user" | "model";
  content: string;
  timestamp: string;
}

export default function ChatInterface() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<number | undefined>();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showHistoryMobile, setShowHistoryMobile] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<ISpeechRecognition | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    loadConversations();
  }, []);

  const loadConversations = async () => {
    try {
      const convs = await api.getConversations();
      setConversations(convs);
    } catch (e) {}
  };

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput("");

    const newMsg: Message = {
      role: "user",
      content: userMsg,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, newMsg]);
    setLoading(true);

    try {
      const res = await api.sendMessage(userMsg, conversationId);
      setConversationId(res.conversation_id);
      setMessages((prev) => [
        ...prev,
        { role: "model", content: res.response, timestamp: new Date().toISOString() },
      ]);
      loadConversations();

      // Text-to-speech
      if ("speechSynthesis" in window && res.response.length < 500) {
        const utterance = new SpeechSynthesisUtterance(res.response.replace(/[#*`]/g, ""));
        utterance.rate = 0.95;
        utterance.pitch = 1.0;
        setSpeaking(true);
        utterance.onend = () => setSpeaking(false);
        window.speechSynthesis.speak(utterance);
      }
    } catch (e: unknown) {
      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          content: `I encountered an error: ${e instanceof Error ? e.message : "Unknown error"}. Please try again.`,
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const startVoice = () => {
    if (!("SpeechRecognition" in window || "webkitSpeechRecognition" in window)) {
      alert("Voice recognition not supported in this browser");
      return;
    }
    const SR = (window as unknown as { SpeechRecognition?: new () => ISpeechRecognition; webkitSpeechRecognition?: new () => ISpeechRecognition }).SpeechRecognition || (window as unknown as { SpeechRecognition?: new () => ISpeechRecognition; webkitSpeechRecognition?: new () => ISpeechRecognition }).webkitSpeechRecognition;
    if (!SR) return;
    const recognition = new SR();
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onstart = () => setListening(true);
    recognition.onresult = (e: ISpeechRecognitionEvent) => {
      const transcript = Array.from(e.results)
        .map((r) => r[0].transcript)
        .join("");
      setInput(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);

    recognitionRef.current = recognition;
    recognition.start();
  };

  const stopVoice = () => {
    recognitionRef.current?.stop();
    setListening(false);
  };

  const loadConversation = async (id: number) => {
    try {
      const conv = await api.getConversation(id);
      setMessages(conv.messages as Message[]);
      setConversationId(id);
      setShowHistoryMobile(false);
    } catch (e) {}
  };

  const newChat = () => {
    setMessages([]);
    setConversationId(undefined);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="flex h-[calc(100vh-5rem)] md:h-full gap-4 relative">
      {/* Mobile history toggle button */}
      <div className="md:hidden absolute top-2 right-2 z-20">
        <button
          onClick={() => setShowHistoryMobile(!showHistoryMobile)}
          className="px-3 py-1.5 text-xs bg-slate-900/90 border border-blue-800/40 text-blue-300 rounded-xl backdrop-blur-md"
        >
          {showHistoryMobile ? "Close History" : "📜 Past Chats"}
        </button>
      </div>

      {/* Conversation history sidebar (responsive) */}
      <div
        className={`${
          showHistoryMobile ? "flex absolute inset-0 z-30" : "hidden"
        } md:flex w-full md:w-64 flex-shrink-0 bg-slate-950/90 md:bg-black/20 rounded-2xl border border-blue-900/20 overflow-hidden flex-col backdrop-blur-lg md:backdrop-blur-none`}
      >
        <div className="p-3 border-b border-blue-900/20">
          <button
            onClick={newChat}
            className="w-full flex items-center gap-2 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => loadConversation(conv.id)}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                conv.id === conversationId
                  ? "bg-blue-600/20 text-blue-300 border border-blue-600/30"
                  : "text-gray-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <p className="font-medium truncate">{conv.title}</p>
              <p className="text-xs text-gray-600 truncate mt-0.5">{conv.preview}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Main chat area */}
      <div className="flex-1 flex flex-col bg-black/20 rounded-2xl border border-blue-900/20 overflow-hidden">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center justify-center h-full text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-cyan-400/20 border border-blue-500/30 flex items-center justify-center mb-4">
                <Bot className="w-8 h-8 text-blue-400" />
              </div>
              <h3 className="text-xl font-semibold text-white mb-2">Hello, {user?.name?.split(" ")[0]}!</h3>
              <p className="text-gray-400 max-w-sm">
                I&apos;m AURA, your personal AI assistant. Ask me to plan your day, manage tasks, research topics, or just chat.
              </p>
              <div className="mt-6 grid grid-cols-2 gap-2 max-w-md w-full">
                {[
                  "Plan my day tomorrow",
                  "What tasks are overdue?",
                  "Create a study schedule",
                  "Remind me to exercise",
                ].map((prompt) => (
                  <button
                    key={prompt}
                    onClick={() => setInput(prompt)}
                    className="px-3 py-2 text-sm text-blue-300 bg-blue-900/20 border border-blue-800/40 rounded-lg hover:bg-blue-800/30 transition-colors text-left"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          )}

          <AnimatePresence>
            {messages.map((msg, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex gap-3 ${msg.role === "user" ? "flex-row-reverse" : "flex-row"}`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                    msg.role === "user"
                      ? "bg-blue-600"
                      : "bg-gradient-to-br from-blue-500 to-cyan-400"
                  }`}
                >
                  {msg.role === "user" ? (
                    <User className="w-4 h-4 text-white" />
                  ) : (
                    <Bot className="w-4 h-4 text-white" />
                  )}
                </div>
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                    msg.role === "user"
                      ? "bg-blue-600 text-white rounded-tr-sm"
                      : "bg-white/5 border border-blue-900/30 text-gray-100 rounded-tl-sm"
                  }`}
                >
                  {msg.role === "model" ? (
                    <div className="prose prose-invert prose-sm max-w-none">
                      <ReactMarkdown>{msg.content}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-sm">{msg.content}</p>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>

          {loading && (
            <div className="flex gap-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-400 flex items-center justify-center">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-white/5 border border-blue-900/30 rounded-2xl rounded-tl-sm px-4 py-3">
                <div className="flex gap-1">
                  {[0, 1, 2].map((i) => (
                    <motion.div
                      key={i}
                      animate={{ y: [0, -4, 0] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.1 }}
                      className="w-2 h-2 rounded-full bg-blue-400"
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input area */}
        <div className="p-4 border-t border-blue-900/20">
          <div className="flex gap-2 items-end">
            <div className="flex-1 relative">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Message AURA... (Shift+Enter for newline)"
                rows={1}
                className="w-full bg-white/5 border border-blue-900/40 rounded-xl px-4 py-3 text-white placeholder-gray-500 resize-none focus:outline-none focus:border-blue-500 text-sm"
                style={{ minHeight: 44, maxHeight: 120 }}
              />
            </div>
            <button
              onClick={listening ? stopVoice : startVoice}
              className={`p-3 rounded-xl border transition-colors ${
                listening
                  ? "bg-red-600 border-red-500 text-white"
                  : "bg-white/5 border-blue-900/40 text-blue-400 hover:bg-blue-900/20"
              }`}
            >
              {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            {speaking && (
              <div className="p-3 rounded-xl border border-blue-900/40 bg-white/5">
                <Volume2 className="w-5 h-5 text-cyan-400 animate-pulse" />
              </div>
            )}
            <button
              onClick={send}
              disabled={!input.trim() || loading}
              className="p-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
