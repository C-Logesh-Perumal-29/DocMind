# DocMind - Local Setup and Test Guide

This guide helps you run and test DocMind locally on Windows (PowerShell), starting from **MySQL** installation. **Docker and Redis are not required** for local development.

## 1) Prerequisites

Install these first:

- Python 3.11+
- Node.js 20+ and npm
- **MySQL 8+** (running locally as a service)
- **Ollama** (local) for embeddings and chat — install from [ollama.com](https://ollama.com), pull an embedding model (`ollama pull nomic-embed-text`) and a chat model (`ollama pull llama3.2` or similar). Chat uses the **OpenAI-compatible** endpoint: set **`BASE_URL=http://127.0.0.1:11434/v1`** and **`API_KEY=ollama`** (see below). For **Ollama Cloud**, use **`BASE_URL=https://ollama.com/v1`** and a real **`API_KEY`**.
- **Image OCR** — **`image/*`** uploads use **only** **Ollama vision** via the same **`LLM_BASE_URL`** / **`LLM_API_KEY`** as chat (`IMAGE_OCR_MODEL`, default **`llava`** — run `ollama pull llava` locally). The model must support **vision**. There is no Tesseract fallback; failed OCR fails ingestion for that upload. For **Ollama Cloud**, set a Cloud vision model (e.g. `ministral-3:14b-cloud`) and matching **`LLM_BASE_URL`** / **`LLM_API_KEY`**.
- Git

---

## 2) Clone and Open Project

```powershell
git clone <your-repo-url>
cd "New Pro"
```

---

## 3) Install and Configure MySQL

1. Install MySQL Server 8+ and start the service.
2. Create a database and user (example):

```sql
CREATE DATABASE docmind CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'docmind'@'localhost' IDENTIFIED BY 'your_password';
GRANT ALL PRIVILEGES ON docmind.* TO 'docmind'@'localhost';
FLUSH PRIVILEGES;
```

3. Note your host (often `127.0.0.1`), port (`3306`), database name, user, and password for `DATABASE_URL`.

---

## 4) Backend Setup (FastAPI)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Create environment file:

```powershell
Copy-Item .env.example .env
```

Edit `backend/.env` and set at least:

- **`DATABASE_URL`** — must use the **async** driver for the app:  
  `mysql+asyncmy://USER:PASSWORD@127.0.0.1:3306/docmind`  
  (Replace `USER`, `PASSWORD`, host, port, and database name as needed.)
- **`JWT_SECRET_KEY`** — use a long random secret in development.

**LLM chat (OpenAI Python SDK + Ollama’s OpenAI-compatible `/v1/chat/completions`):**

- **`BASE_URL`** or **`LLM_BASE_URL`** — must end with **`/v1`**, e.g. `http://127.0.0.1:11434/v1` (local) or `https://ollama.com/v1` (Cloud). The app appends `/v1` if you omit it.
- **`API_KEY`** or **`LLM_API_KEY`** — for local Ollama use **`ollama`** (or leave empty; the app defaults to `ollama`). For Cloud, use a real key from [ollama.com/settings/keys](https://ollama.com/settings/keys). Aliases: **`OPENAI_API_KEY`**, **`OLLAMA_API_KEY`**.
- **`MODEL`** or **`LLM_MODEL`** — e.g. `llama3.2` locally; Cloud models like `ministral-3:14b-cloud` when using Cloud **`BASE_URL`**. Aliases: **`OPENAI_MODEL`**, **`OLLAMA_CHAT_MODEL`**.
- Legacy: **`OLLAMA_CLOUD_BASE_URL`** is an alias for the same base URL as **`LLM_BASE_URL`**.

**Image OCR (vision transcription for `image/*` uploads):**

- **`IMAGE_OCR_MODEL`** — default **`llava`** (pull with `ollama pull llava`). Uses the same OpenAI-compatible host as **`LLM_BASE_URL`** (must end with `/v1`). For **Ollama Cloud** vision models, set **`IMAGE_OCR_MODEL`** accordingly and use Cloud **`LLM_BASE_URL`** / **`LLM_API_KEY`**. If the model is missing or does not support vision, ingestion **fails** for that upload (no fallback).
- **`IMAGE_OCR_MAX_SIDE_PX`** — optional (default `2048`): longest edge in pixels before resize, to limit payload size.

**Embeddings (local Ollama):**

- **`OLLAMA_EMBEDDING_BASE_URL`** — default `http://127.0.0.1:11434`.
- **`OLLAMA_EMBEDDING_MODEL`** — must be pulled locally, e.g. `nomic-embed-text`. Each model uses a **separate Chroma collection**; after switching models, **re-upload** documents or delete `chroma_data` so vectors match the new embedding size.

**Offline / CI without a real LLM:**

- **`USE_MOCK_LLM=true`** — uses the mock LLM client. Embeddings still require local Ollama for real retrieval.

**Migrations:** Alembic uses a **sync** driver (`pymysql`). If `DATABASE_URL` is `mysql+asyncmy://...`, [backend/alembic/env.py](backend/alembic/env.py) converts it to `mysql+pymysql://...` automatically. You can also set `sqlalchemy.url` in [backend/alembic.ini](backend/alembic.ini) as a fallback.

---

## 5) Database Migration

From the `backend` directory (with venv activated):

```powershell
alembic upgrade head
```

If the `alembic` command is not found:

```powershell
python -m alembic upgrade head
```

**Fresh MySQL only:** If you previously used PostgreSQL with this project, create a new MySQL database and run migrations there; cross-database data migration is not included.

---

## 6) Run Backend API

From `backend`:

```powershell
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Health check:

- Open: [http://localhost:8000/health](http://localhost:8000/health)
- Expected response:

```json
{"status":"ok"}
```

API docs:

- [http://localhost:8000/docs](http://localhost:8000/docs)

---

## 7) Frontend Setup (React + Vite)

Open a new terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
```

Run frontend:

```powershell
npm run dev
```

Open:

- [http://localhost:5173](http://localhost:5173)

---

## 8) End-to-End Test Flow

1. Register a user from UI (`/register`)
2. Login (`/login`)
3. Go to dashboard
4. Click **Upload document** (dialog), upload a file (`.pdf`, `.docx`, `.txt`, `.csv`, or an image for OCR)
5. Check document status in the list (`queued` → `processing` → `ready`)
6. Open chat for one document (`/chat/{id}`) or select multiple ready documents and **Chat with selected** (`/chat?ids=...`)
7. Ask a question — the API uses `POST /api/v1/query` with **`document_ids`** (array) and **`question`**
8. Optional: PDF preview loads via `GET /api/v1/documents/{id}/file` (authenticated blob in the UI)
9. Delete a document from the list — DB row, Chroma vectors, and file on disk are removed

---

## 9) Verify build

Frontend production build:

```powershell
cd frontend
npm run build
```

---

## 10) Common Issues and Fixes

- **`Access denied for user 'root'@'localhost' (1045)`**
  - The password in `DATABASE_URL` does not match your MySQL user. Edit `backend/.env` and set the real user and password (not the example `password`).
  - Prefer a dedicated MySQL user for `docmind` instead of `root`.
  - If the password contains `@`, `:`, `/`, or spaces, URL-encode it in the connection string (e.g. `@` becomes `%40`).
- **Database connection error**
  - Ensure MySQL is running, the database exists, and `DATABASE_URL` in `backend/.env` matches your user/password/host.
  - Settings load from `backend/.env` using an absolute path, so Alembic works even if your shell’s current directory is not `backend`.
  - For Alembic, `pip install pymysql` is required; migrations convert `mysql+asyncmy://` to `mysql+pymysql://` automatically.
- **CORS issues**
  - Confirm the frontend origin and backend CORS settings in `backend/app/main.py`.
- **Alembic migration fails**
  - Verify privileges for the MySQL user on the `docmind` database.
  - On a schema that already had old Postgres migrations, use a **new** MySQL database and run `alembic upgrade head` from scratch.
- **Embeddings / local Ollama**
  - Ensure Ollama is running and `OLLAMA_EMBEDDING_MODEL` is pulled. Connection errors usually mean the local API is down or the model name is wrong.
- **Chat / LLM `502` or “authentication failed” (401)**
  - For **local chat**, set **`BASE_URL=http://127.0.0.1:11434/v1`**, **`API_KEY=ollama`** (or leave key empty), and `ollama pull` your **`MODEL`**. Do not point **`BASE_URL`** at `https://ollama.com` unless you use a **Cloud API key**.
  - For **Ollama Cloud**, set **`BASE_URL=https://ollama.com/v1`** and a valid **`API_KEY`** from [ollama.com/settings/keys](https://ollama.com/settings/keys).
- **Chroma / vector DB errors**
  - If queries fail with **embedding dimension mismatch** (e.g. 384 vs 768), you likely have an old collection from a previous embedding model. Delete `chroma_data` or re-upload all documents after changing `OLLAMA_EMBEDDING_MODEL`.
  - If the app crashes on startup with Chroma/SQLite errors, stop the server, delete the `chroma_data` directory (or your `CHROMA_PERSIST_DIRECTORY`), and restart so Chroma can recreate it. **This removes indexed chunks.**
- **Image OCR**
  - Only **Ollama vision** (`IMAGE_OCR_MODEL`) using **`LLM_BASE_URL`** / **`API_KEY`**. Ensure the model supports vision and is available on your host. If the vision call fails, the document is marked **failed** (no Tesseract fallback).

---

## 11) Suggested Next Steps

- Tune `top_k` / chunk size for your documents and models
- Add tenant scoping at the DB query layer for all entities
- Optional: add **Celery + Redis** later for background workers if you outgrow in-process `asyncio` ingestion
- Prepare Railway (backend) and Vercel (frontend) deployment configs
