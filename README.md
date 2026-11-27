# AURA — Autonomous Understanding & Responsive Assistant

A full-stack, agentic AI personal life assistant built with **Next.js 16 (TypeScript + Tailwind + Framer Motion)**, **FastAPI**, **Google Gemini**, **ChromaDB (RAG)**, and **SQLAlchemy**.

Built by **Ayush Singh** · BTech Computer Science Final-Year Project.

## Architecture

- **Frontend (`AURA/frontend`)**: Dark-first glassmorphism UI with Dashboard, AI Assistant (Voice + Markdown), Tasks, Smart Calendar, Long-Term Memory, Knowledge Base (RAG), Productivity Analytics (Recharts), Settings, and Admin Panel.
- **Backend (`AURA/backend`)**: Async FastAPI REST + WebSocket server with JWT & Google OAuth 2.0, SQLite/PostgreSQL persistence, ChromaDB vector store, and a multi-agent orchestrator (`planning`, `productivity`, `research`, `memory`, `automation`, `communication`, `general`).

## Quick Start

### 1. Backend
```bash
cd AURA/backend
cp .env.example .env
# Add GEMINI_API_KEY, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET to .env
pip install -r requirements.txt
uvicorn main:app --reload
```

### 2. Frontend
```bash
cd AURA/frontend
cp .env.local.example .env.local
npm install
npm run dev
```

### 3. Docker
```bash
cd AURA
docker-compose up --build
```
