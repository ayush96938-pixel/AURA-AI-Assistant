const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    if (typeof window !== "undefined") {
      this.token = localStorage.getItem("aura_token");
    }
  }

  setToken(token: string) {
    this.token = token;
    if (typeof window !== "undefined") {
      localStorage.setItem("aura_token", token);
    }
  }

  clearToken() {
    this.token = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem("aura_token");
      localStorage.removeItem("aura_user");
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(options.headers as Record<string, string>),
    };

    if (this.token) {
      headers["Authorization"] = `Bearer ${this.token}`;
    }

    const res = await fetch(`${this.baseUrl}${endpoint}`, {
      ...options,
      headers,
    });

    if (!res.ok) {
      const error = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(error.detail || "Request failed");
    }

    if (res.status === 204) return {} as T;
    return res.json();
  }

  // Auth
  async login(email: string, password: string) {
    return this.request<{ access_token: string; user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  }

  async register(name: string, email: string, password: string) {
    return this.request<{ access_token: string; user: User }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password }),
    });
  }

  async getGoogleAuthUrl() {
    return this.request<{ auth_url: string }>("/api/auth/google");
  }

  async getMe() {
    return this.request<User>("/api/auth/me");
  }

  async updateProfile(data: Partial<User & { preferences: object }>) {
    return this.request<{ message: string }>("/api/auth/profile", {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  // Chat
  async sendMessage(message: string, conversationId?: number) {
    return this.request<{ response: string; conversation_id: number }>("/api/chat/send", {
      method: "POST",
      body: JSON.stringify({ message, conversation_id: conversationId }),
    });
  }

  async getDailyBriefing(tasksCount: number, eventsCount: number) {
    return this.request<{ briefing: string; greeting: string }>("/api/chat/briefing", {
      method: "POST",
      body: JSON.stringify({ tasks_count: tasksCount, events_count: eventsCount }),
    });
  }

  async getConversations() {
    return this.request<Conversation[]>("/api/chat/conversations");
  }

  async getConversation(id: number) {
    return this.request<ConversationDetail>(`/api/chat/conversations/${id}`);
  }

  async deleteConversation(id: number) {
    return this.request<{ message: string }>(`/api/chat/conversations/${id}`, {
      method: "DELETE",
    });
  }

  // Tasks
  async getTasks(filters?: { status?: string; priority?: string; category?: string }) {
    const params = new URLSearchParams(filters as Record<string, string>).toString();
    return this.request<Task[]>(`/api/tasks/${params ? "?" + params : ""}`);
  }

  async createTask(data: Partial<Task>) {
    return this.request<{ id: number; title: string; status: string }>("/api/tasks/", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateTask(id: number, data: Partial<Task>) {
    return this.request<{ message: string }>(`/api/tasks/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteTask(id: number) {
    return this.request<{ message: string }>(`/api/tasks/${id}`, {
      method: "DELETE",
    });
  }

  async getTaskStats() {
    return this.request<TaskStats>("/api/tasks/stats");
  }

  // Calendar
  async getEvents(start?: string, end?: string) {
    const params = new URLSearchParams();
    if (start) params.append("start", start);
    if (end) params.append("end", end);
    return this.request<CalendarEvent[]>(`/api/calendar/?${params}`);
  }

  async createEvent(data: Partial<CalendarEvent>) {
    return this.request<{ id: number; title: string }>("/api/calendar/", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateEvent(id: number, data: Partial<CalendarEvent>) {
    return this.request<{ message: string }>(`/api/calendar/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    });
  }

  async deleteEvent(id: number) {
    return this.request<{ message: string }>(`/api/calendar/${id}`, {
      method: "DELETE",
    });
  }

  // Memory
  async getMemories(category?: string) {
    const params = category ? `?category=${category}` : "";
    return this.request<Memory[]>(`/api/memory/${params}`);
  }

  async createMemory(data: Partial<Memory>) {
    return this.request<{ id: number; content: string }>("/api/memory/", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async deleteMemory(id: number) {
    return this.request<{ message: string }>(`/api/memory/${id}`, {
      method: "DELETE",
    });
  }

  // Documents
  async getDocuments() {
    return this.request<Document[]>("/api/documents/");
  }

  async uploadDocument(file: File) {
    const formData = new FormData();
    formData.append("file", file);

    const headers: Record<string, string> = {};
    if (this.token) headers["Authorization"] = `Bearer ${this.token}`;

    const res = await fetch(`${this.baseUrl}/api/documents/upload`, {
      method: "POST",
      headers,
      body: formData,
    });
    if (!res.ok) throw new Error("Upload failed");
    return res.json();
  }

  async askDocument(docId: number, question: string) {
    return this.request<{ answer: string; document: string }>(
      `/api/documents/${docId}/ask?question=${encodeURIComponent(question)}`,
      { method: "POST" }
    );
  }

  async deleteDocument(id: number) {
    return this.request<{ message: string }>(`/api/documents/${id}`, {
      method: "DELETE",
    });
  }

  // Analytics
  async getAnalytics() {
    return this.request<AnalyticsData>("/api/analytics/dashboard");
  }

  async getAdminAnalytics() {
    return this.request<AdminAnalytics>("/api/analytics/admin");
  }
}

// Types
export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url?: string;
  is_admin: boolean;
  role: string;
  created_at?: string;
  preferences?: Record<string, unknown>;
}

export interface Task {
  id: number;
  title: string;
  description?: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "pending" | "in_progress" | "completed" | "cancelled";
  category?: string;
  due_date?: string;
  estimated_minutes?: number;
  actual_minutes?: number;
  tags: string[];
  is_recurring: boolean;
  ai_suggested: boolean;
  completed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface TaskStats {
  total: number;
  completed: number;
  pending: number;
  overdue: number;
  completion_rate: number;
}

export interface CalendarEvent {
  id: number;
  title: string;
  description?: string;
  start_time: string;
  end_time: string;
  location?: string;
  color: string;
  event_type: string;
  is_all_day: boolean;
  reminder_minutes?: number;
  ai_created: boolean;
}

export interface Memory {
  id: number;
  content: string;
  category: string;
  importance: number;
  tags: string[];
  source: string;
  access_count: number;
  created_at: string;
}

export interface Document {
  id: number;
  original_name: string;
  file_type: string;
  file_size: number;
  summary?: string;
  chunk_count: number;
  is_indexed: boolean;
  created_at: string;
}

export interface Conversation {
  id: number;
  title: string;
  agent_type: string;
  message_count: number;
  updated_at: string;
  created_at: string;
  preview: string;
}

export interface ConversationDetail {
  id: number;
  title: string;
  messages: Array<{ role: string; content: string; timestamp: string }>;
  created_at: string;
}

export interface AnalyticsData {
  summary: {
    total_tasks: number;
    completed_tasks: number;
    pending_tasks: number;
    overdue_tasks: number;
    completion_rate: number;
    ai_conversations: number;
    productivity_score: number;
  };
  daily_completion: Array<{ date: string; completed: number }>;
  priority_distribution: Array<{ name: string; value: number }>;
  category_distribution: Array<{ name: string; value: number }>;
}

export interface AdminUserRecord extends User {
  is_active: boolean;
  last_login?: string;
  auth_provider: "google" | "email";
  task_stats: {
    total: number;
    completed: number;
    pending: number;
    urgent: number;
    completion_rate: number;
  };
  activity: {
    ai_conversations: number;
    documents_uploaded: number;
    aura_score: number;
  };
}

export interface AdminAnalytics {
  stats: {
    total_users: number;
    active_users: number;
    total_tasks: number;
    total_completed_tasks: number;
    overall_completion_rate: number;
    total_conversations: number;
    total_documents: number;
    total_memories: number;
  };
  recent_users: AdminUserRecord[];
}

export const api = new ApiClient(API_URL);
export default api;
