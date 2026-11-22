# WishSync – AI-Powered Birthday Automation Platform

[![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115%2B-009688.svg)](https://fastapi.tiangolo.com/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16%20%2B%20pgvector-336791.svg)](https://github.com/pgvector/pgvector)
[![Celery](https://img.shields.io/badge/Celery-5.4%2B-37814A.svg)](https://docs.celeryq.dev/)
[![React](https://img.shields.io/badge/React-18%20%2B%20Vite%20%2B%20TS-61DAFB.svg)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC.svg)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Tests-23%20Passed%20(100%25)-success.svg)](https://docs.pytest.org/)

**WishSync** is a full-stack, enterprise-grade AI birthday automation platform engineered for high reliability, strict user data isolation, and thoughtful personalization. It combines a custom **Retrieval-Augmented Generation (RAG)** pipeline powered by **PostgreSQL + pgvector** with background automation orchestrated via **Redis, Celery, and Celery Beat**.

> **Portfolio Focus**: Built for a 2026 Computer Science graduate portfolio to demonstrate senior backend engineering, vector search fundamentals, time-zone sensitive background task scheduling, clean architecture, and modular API design.

---

## Architecture Overview

```mermaid
flowchart TD
    subgraph Frontend ["Frontend (React 18 + Vite + Tailwind CSS)"]
        UI["SaaS Dashboard & 12 Specialized Views"]
        AuthCtx["JWT Auth Context & Axios Interceptors"]
    end

    subgraph Backend ["Backend (FastAPI REST API)"]
        API["REST Endpoints (/api/contacts, /api/memories, /api/ai, /api/messages)"]
        Deps["Auth & User Isolation Guardrails"]
        
        subgraph RAG ["Custom Python RAG Pipeline (No LangChain)"]
            Chunker["Semantic Text Chunker (Overlap & Sentence Aware)"]
            Embedder["Embeddings Engine (text-embedding-3-small, 1536-dim)"]
            Retriever["pgvector Cosine Search (<=> Operator)"]
            Generator["LLM Prompt Compiler & Guardrails"]
        end
    end

    subgraph Storage ["Database & Cache"]
        PG[("PostgreSQL 16 + pgvector Extension")]
        Redis[("Redis In-Memory Broker & Cache")]
    end

    subgraph Automation ["Background Workers (Celery & Celery Beat)"]
        Beat["Celery Beat (Scans every 60s)"]
        Worker["Celery Worker (Idempotent 12:00 AM Dispatch)"]
    end

    subgraph Messaging ["Modular Messaging Adapter Architecture"]
        Factory["MessagingFactory"]
        TG["Telegram Bot API (Official)"]
        WA["WhatsApp Business Cloud API (Official Meta)"]
        IG["Instagram Messaging Graph API (Official Meta)"]
        Mock["Sandbox Mock Adapter (Zero-Config Testing)"]
    end

    UI -->|HTTPS / REST| API
    API --> Deps
    Deps --> RAG
    RAG --> PG
    API --> PG
    
    API -->|Enqueue Task| Redis
    Beat -->|Periodic Check| PG
    Beat -->|Schedule Delivery| Redis
    Redis --> Worker
    Worker --> Factory
    Factory --> TG
    Factory --> WA
    Factory --> IG
    Factory --> Mock
```

---

## Key Technical Innovations

### 1. Custom Python-Based RAG Pipeline (Zero LangChain / LangGraph)
To keep the architecture transparent, explainable, and production-lean, WishSync avoids bulky wrappers like LangChain.
- **Chunking**: `app/rag/chunker.py` handles sentence-boundary chunking with configurable overlap (500 char max, 80 char overlap) so semantic thoughts remain unbroken.
- **1536-Dimensional Embeddings**: `app/llm/embeddings.py` uses OpenAI-compatible embeddings (`text-embedding-3-small`) with deterministic local L2 normalized projection fallback for offline execution.
- **pgvector Vector Similarity**: Direct vector similarity queries in PostgreSQL using pgvector's cosine distance operator `<=>`:
  $$\text{Cosine Similarity} = 1 - (\vec{u} \cdot \vec{v})$$
- **Strict Contact Isolation**: Memory queries are indexed and strictly filtered by both `user_id` and `contact_id`. The AI is mathematically incapable of leaking memories between different contacts.
- **Anti-Hallucination Guardrails**: Prompts enforce that the model *only* references provided memories, preventing invented stories.

### 2. Timezone-Aware Midnight Scheduling (Celery + Celery Beat)
- **12:00 AM Recipient Timezone**: A contact's birthday is celebrated at midnight *in their local timezone* (e.g., IST, EST, GMT), not the server's time.
- **Leap-Year Edge Cases**: Contacts born on February 29 automatically receive their greeting on February 28 during non-leap years, guaranteeing wishes are never skipped.
- **Idempotency & Race Prevention**: `ScheduledJob` enforces a `UniqueConstraint('contact_id', 'target_year')`. Jobs are transitioned to `executing` atomically before background dispatch.
- **Recurring Annual Execution**: Once a wish is successfully delivered for year $Y$, the system automatically creates the scheduled job for $Y + 1$.
- **Restart-Safe**: Scheduled delivery dates are stored in persistent PostgreSQL tables rather than volatile worker memory.

### 3. Modular Messaging Adapter Architecture
WishSync enforces strict software engineering principles:
- **Clean Adapter Pattern**: `MessagingAdapter` abstract base class with `send_message()` and `verify_credentials()`.
- **Telegram Bot API**: Live transmission via official Bot HTTP API.
- **WhatsApp Business Cloud API**: Compliant Meta Graph API integration with phone number verification.
- **Instagram Messaging API**: Official Graph API for creator/business accounts.
- **Sandbox Mock Adapter**: Built-in mock for development, testing, and interview demonstrations without requiring API keys.
- **Ethical Automation Policy**: Zero unauthorized browser scraping, zero WhatsApp Web reverse engineering, zero password scraping.

---

## Tech Stack

| Layer | Technology | Justification |
| :--- | :--- | :--- |
| **Backend** | Python 3.11+, FastAPI | Asynchronous performance, automatic OpenAPI documentation, clean dependency injection. |
| **Database** | PostgreSQL 16 + pgvector | ACID relational integrity combined with high-performance native vector similarity search. |
| **ORM & Migrations**| SQLAlchemy 2.0, Alembic | Type-safe declarative models and version-controlled transactional database migrations. |
| **Task Queue** | Redis, Celery, Celery Beat | Industrial background task processing, persistent scheduling, and exponential backoff retry. |
| **AI / RAG** | OpenAI Compatible API, NumPy | Native Python retrieval and prompt engineering with offline fallback capability. |
| **Frontend** | React 18, TypeScript, Vite | Modern developer experience, strict typing, fast HMR. |
| **Styling** | Tailwind CSS | Soft purple and lavender aesthetic, responsive SaaS design system. |
| **Testing** | Pytest, FastAPI TestClient | 23 comprehensive tests covering auth, CRUD, RAG, dates, leap years, and adapters. |

---

## Getting Started

### Prerequisites
- Python 3.11 or higher
- Node.js 18 or higher & npm
- PostgreSQL 16 with `pgvector` extension
- Redis server

---

### Local Installation (Step-by-Step)

#### 1. Clone the repository
```bash
git clone https://github.com/your-username/wishsync.git
cd wishsync
```

#### 2. Backend Setup
```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt
pip install "psycopg[binary]>=3.2.0"

# Copy environment template
cp ../.env.example .env

# Run database migrations
alembic upgrade head

# Seed database with sample contacts & pgvector memories
python seed.py
```

*Default Demo Credentials:*
- **Email**: `demo@wishsync.io`
- **Password**: `Password123!`

#### 3. Run Backend API Server
```bash
uvicorn app.main:app --reload --port 8000
```
Interactive Swagger docs: `http://localhost:8000/docs`

#### 4. Run Celery Background Workers
In separate terminal tabs with `venv` activated:
```bash
# Terminal A: Celery Worker
cd backend
source venv/bin/activate
celery -A app.tasks.celery_app.celery_app worker --loglevel=info

# Terminal B: Celery Beat (Periodic Scheduler)
cd backend
source venv/bin/activate
celery -A app.tasks.celery_app.celery_app beat --loglevel=info
```

#### 5. Frontend Setup
```bash
cd ../frontend

# Install npm packages
npm install

# Start Vite dev server
npm run dev
```
Open `http://localhost:5173` in your browser.

---

### Running with Docker Compose

To start the entire platform (PostgreSQL + pgvector, Redis, FastAPI backend, Celery worker, Celery Beat, and React frontend) with a single command:

```bash
docker-compose up --build
```

Access:
- **Frontend Dashboard**: `http://localhost:5173`
- **Backend API & Swagger**: `http://localhost:8000/docs`
- **PostgreSQL**: `localhost:5432`

---

## Running Automated Tests

Run the full Pytest suite covering all 23 unit and integration test scenarios:

```bash
cd backend
source venv/bin/activate
pytest -v
```

### Test Suite Highlights
- `test_auth.py`: Registration, password hashing, JWT expiration, duplicate checks.
- `test_contacts.py`: Contact lifecycle, upcoming birthday computation, strict user data isolation.
- `test_memories.py`: Memory CRUD, chunking, and vector indexing.
- `test_rag_and_llm.py`: Semantic similarity retrieval, tone modulation, prompt compilation, template fallback.
- `test_date_and_scheduling.py`: Timezone conversion, leap-year (Feb 29) handling, duplicate prevention.
- `test_messaging_adapters.py`: Mock, Telegram, WhatsApp Cloud API, Instagram validation and send-now execution.

---

## REST API Reference

| Method | Endpoint | Description | Protected |
| :--- | :--- | :--- | :---: |
| `POST` | `/api/auth/register` | Register new user account with hashed password | No |
| `POST` | `/api/auth/login` | Authenticate and obtain JWT bearer token | No |
| `GET` | `/api/auth/me` | Fetch authenticated user profile | Yes |
| `GET` | `/api/contacts` | List contacts with days-until-birthday countdown | Yes |
| `POST` | `/api/contacts` | Create a new contact with preferred platform | Yes |
| `GET` | `/api/contacts/{id}` | Retrieve contact details | Yes |
| `PUT` | `/api/contacts/{id}` | Update contact info & recalculate schedules | Yes |
| `DELETE`| `/api/contacts/{id}` | Delete contact and cascade delete memories | Yes |
| `POST` | `/api/contacts/{id}/memories` | Store memory & compute 1536-dim pgvector embedding | Yes |
| `GET` | `/api/contacts/{id}/memories` | List personal memory bank for contact | Yes |
| `DELETE`| `/api/memories/{id}` | Delete memory and associated vector records | Yes |
| `POST` | `/api/ai/generate-message` | Run custom RAG retrieval and generate wish | Yes |
| `POST` | `/api/ai/regenerate-message` | Re-generate wish with custom instructions | Yes |
| `POST` | `/api/messages/schedule` | Schedule wish for 12:00 AM recipient timezone | Yes |
| `GET` | `/api/messages/scheduled` | List pending scheduled messages | Yes |
| `DELETE`| `/api/messages/{id}/schedule`| Cancel a pending scheduled wish | Yes |
| `POST` | `/api/messages/{id}/send-now` | Immediately dispatch or retry message | Yes |
| `GET` | `/api/messages/history` | Message delivery audit history | Yes |
| `GET` | `/api/integrations` | List status of messaging platform connections | Yes |
| `POST` | `/api/integrations/{platform}/connect`| Connect & verify official platform tokens | Yes |
| `GET` | `/api/dashboard/stats` | KPI stats, today's birthdays & delivery logs | Yes |

---

## 2026 Fresher Technical Interview Preparation Guide

When discussing WishSync during technical interviews, use these concepts to articulate architectural decisions:

### 1. "Why did you implement a custom RAG pipeline instead of using LangChain or LlamaIndex?"
> *"I deliberately built the retrieval and generation pipeline in pure Python to demonstrate a first-principles understanding of vector embeddings, similarity search, and context formatting. LangChain adds substantial abstraction overhead and makes debugging difficult. By managing the chunking, cosine distance computation via pgvector, and prompt templates directly in Python, the pipeline is faster, easier to inspect, and completely transparent."*

### 2. "How does pgvector perform similarity search?"
> *"In PostgreSQL, pgvector represents high-dimensional embeddings as dense vector data types. In WishSync, we store 1536-dimensional embeddings and query them using the cosine distance operator (`<=>`). Cosine similarity is calculated as $1 - \text{cosine\_distance}$. We index vectors with IVFFlat or HNSW indexes for sub-millisecond retrieval and always filter by `user_id` and `contact_id` in the `WHERE` clause before sorting."*

### 3. "How do you handle timezones and leap years for 12:00 AM delivery?"
> *"Every contact record includes an IANA timezone identifier (e.g., `America/New_York`, `Asia/Kolkata`). When calculating the scheduled delivery time, the application finds midnight in the contact's local timezone and converts that localized timestamp to UTC. For contacts born on February 29, the system detects whether the target year is a leap year; if not, it automatically shifts delivery to February 28, guaranteeing the person receives their wish on the final day of February without missing an annual cycle."*

### 4. "How do you ensure messages are not sent twice if the worker restarts?"
> *"We implement database-level idempotency. The `scheduled_jobs` table has a composite unique constraint on `(contact_id, target_year)`. When Celery Beat runs its 60-second periodic scan, it queries pending jobs whose UTC delivery timestamp is due, transitions their status to `executing` within a database transaction, and enqueues the worker task. Once sent, the status is marked `completed` and logged in `message_logs`. If the application restarts, completed jobs are never re-evaluated."*

### 5. "Why did you choose Telegram and official Meta APIs instead of WhatsApp Web automation?"
> *"Unofficial automation using browser scraping or reverse-engineered WebSockets violates WhatsApp's Terms of Service, leads to immediate phone number bans, and is fragile in production. WishSync follows enterprise engineering standards by integrating only official developer APIs: Telegram Bot API, Meta WhatsApp Business Cloud API, and Meta Instagram Graph API. For personal accounts without API access, WishSync provides a manual-copy fallback rather than pretending a message was delivered."*

---

## License

This project is licensed under the MIT License. Developed for software engineering portfolio and interview demonstrations.

