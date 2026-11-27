"use client";
import { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import api, { Document } from "@/lib/api";
import { FileText, Upload, Trash2, Send, Loader2, Bot, Sparkles } from "lucide-react";
import ReactMarkdown from "react-markdown";

export default function KnowledgeBasePage() {
  const [docs, setDocs] = useState<Document[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [question, setQuestion] = useState("");
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    loadDocs();
  }, []);

  const loadDocs = async () => {
    try {
      const data = await api.getDocuments();
      setDocs(data);
      if (data.length > 0 && !selectedDoc) setSelectedDoc(data[0]);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await api.uploadDocument(file);
      await loadDocs();
    } catch (err) {
      alert("Upload failed. Supported formats: PDF, DOCX, TXT, MD");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoc || !question.trim()) return;
    setAsking(true);
    setAnswer("");
    try {
      const res = await api.askDocument(selectedDoc.id, question.trim());
      setAnswer(res.answer);
    } catch (err: unknown) {
      setAnswer(`Error: ${err instanceof Error ? err.message : "Failed to query document"}`);
    } finally {
      setAsking(false);
    }
  };

  const handleDelete = async (id: number) => {
    await api.deleteDocument(id);
    if (selectedDoc?.id === id) {
      setSelectedDoc(null);
      setAnswer("");
    }
    loadDocs();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <FileText className="w-6 h-6 text-blue-400" /> Personal Knowledge Base
          </h1>
          <p className="text-gray-400 text-sm">Upload PDFs, DOCX, TXT, or Markdown notes and query them with RAG</p>
        </div>
        <div>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.docx,.txt,.md"
            onChange={handleUpload}
            className="hidden"
          />
          <button
            onClick={() => fileRef.current?.click()}
            disabled={uploading}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-medium disabled:opacity-50"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {uploading ? "Indexing..." : "Upload Document"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Document List */}
        <div className="glass rounded-2xl border border-blue-900/20 p-4 space-y-2">
          <h2 className="text-sm font-semibold text-gray-300 px-2 mb-2">Uploaded Documents ({docs.length})</h2>
          {loading ? (
            <div className="skeleton h-24 rounded-xl" />
          ) : docs.length === 0 ? (
            <p className="text-xs text-gray-500 p-4 text-center">No documents uploaded yet.</p>
          ) : (
            docs.map((doc) => (
              <div
                key={doc.id}
                onClick={() => {
                  setSelectedDoc(doc);
                  setAnswer("");
                }}
                className={`p-3 rounded-xl cursor-pointer transition-all flex items-center justify-between gap-2 border ${
                  selectedDoc?.id === doc.id
                    ? "bg-blue-600/20 border-blue-500/40 text-white"
                    : "bg-white/2 border-transparent hover:bg-white/5 text-gray-300"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium truncate">{doc.original_name}</p>
                  <p className="text-xs text-gray-500">
                    {doc.file_type.toUpperCase()} · {doc.chunk_count} chunks
                  </p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(doc.id);
                  }}
                  className="text-gray-500 hover:text-red-400 p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Document Summary & RAG Q&A */}
        <div className="lg:col-span-2 glass rounded-2xl border border-blue-900/20 p-6 flex flex-col gap-5">
          {selectedDoc ? (
            <>
              <div>
                <h2 className="text-lg font-semibold text-white">{selectedDoc.original_name}</h2>
                {selectedDoc.summary && (
                  <div className="mt-3 p-4 rounded-xl bg-blue-900/10 border border-blue-800/30">
                    <div className="flex items-center gap-1.5 text-xs text-blue-400 font-medium mb-1">
                      <Sparkles className="w-3.5 h-3.5" /> AI SUMMARY
                    </div>
                    <p className="text-sm text-gray-300 leading-relaxed">{selectedDoc.summary}</p>
                  </div>
                )}
              </div>

              <form onSubmit={handleAsk} className="flex gap-2">
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={`Ask a question about ${selectedDoc.original_name}...`}
                  className="flex-1 bg-white/5 border border-blue-900/40 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  disabled={asking || !question.trim()}
                  className="px-5 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl disabled:opacity-50 flex items-center gap-2 text-sm"
                >
                  {asking ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  Ask
                </button>
              </form>

              {answer && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-5 rounded-2xl bg-white/5 border border-blue-900/30"
                >
                  <div className="flex items-center gap-2 text-xs text-cyan-400 font-medium mb-2">
                    <Bot className="w-4 h-4" /> AURA RAG RESPONSE
                  </div>
                  <div className="prose prose-invert prose-sm max-w-none">
                    <ReactMarkdown>{answer}</ReactMarkdown>
                  </div>
                </motion.div>
              )}
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-16 text-center">
              <FileText className="w-12 h-12 text-gray-700 mb-3" />
              <p className="text-gray-400">Select or upload a document to summarize and ask questions.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
