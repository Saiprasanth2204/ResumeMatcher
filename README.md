# ResumeMatcher

**Job-specific resume alignment for Indian IT professionals.**  
Fast, affordable, single-flow: upload resume → paste JD → get optimization report.

## Repo structure

- **`app/`** – FastAPI backend (auth, upload, reports, payments, matching pipeline)
- **`web/`** – React (Vite) + TypeScript + Tailwind web app
- **`mobile/`** – React Native (Expo) mobile app

## Backend (FastAPI)

### Requirements

- **Python 3.11, 3.12, or 3.13.**  
  **Do not use Python 3.14** – dependencies like `pydantic-core` (Rust/PyO3) only support up to 3.13. Use 3.12 or 3.13 for the best experience.

### Setup

```bash
cd /Users/sai/PycharmProjects/ResumeMatcher

# Use Python 3.12 or 3.13 (required – 3.14 will fail to build pydantic-core)
python3.12 -m venv .venv
# If your default python3 is 3.14, install 3.12 first, e.g.:
#   macOS (Homebrew): brew install python@3.12 && /opt/homebrew/bin/python3.12 -m venv .venv
#   pyenv: pyenv install 3.12.0 && pyenv local 3.12.0 && python -m venv .venv

source .venv/bin/activate   # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
cp .env.example .env
# Edit .env: DATABASE_URL, JWT_SECRET, OPENAI_API_KEY, RAZORPAY_* (optional)
```

### Database

**Local default: SQLite** (no install). The app uses `sqlite+aiosqlite:///./resumematcher.db` by default; the file is created in the project root.

**Migrations (Alembic):**

```bash
# Create DB and run all migrations (first time)
alembic upgrade head

# After changing models: create a new revision
alembic revision --autogenerate -m "describe change"
alembic upgrade head

# Rollback one revision
alembic downgrade -1
```

For **production**, set `DATABASE_URL` to PostgreSQL (e.g. `postgresql+asyncpg://user:pass@host:5432/dbname`) and run `alembic upgrade head` before starting the app. Tables are also created on startup via `Base.metadata.create_all` if they don’t exist (convenience for local SQLite).

### Run

```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
# or: python main.py
```

API docs: http://localhost:8000/docs

### Env vars (see `.env.example`)

- `DATABASE_URL` – Optional. Default: `sqlite+aiosqlite:///./resumematcher.db`. Use `postgresql+asyncpg://...` for production.
- `JWT_SECRET` – Auth signing key
- `OPENAI_API_KEY` – LLM (cheap/medium/premium models in config)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` – Payments

---

## Web app

### Setup & run

```bash
cd web
npm install
npm run dev
```

Set Vite proxy in `vite.config.ts` so `/api` goes to your backend (default `http://localhost:8000`).  
Open http://localhost:5173 – Landing → Sign in / Register (email + password) → Upload resume + paste JD → Generate report.

---

## Mobile app (Expo)

### Setup & run

```bash
cd mobile
npm install
# Add assets/icon.png (1024x1024) for Expo icon, or remove from app.json
npx expo start
```

Set backend URL: create `.env` with `EXPO_PUBLIC_API_URL=http://YOUR_BACKEND_URL/api/v1` (e.g. your Railway URL or `http://localhost:8000/api/v1` for emulator).

---

## Product summary

- **Auth:** Email + password. Register and login; JWT stored in client. No social login.
- **Plans:** Free 1 report lifetime; Paid ₹399/mo (10 reports); Single report ₹199.
- **Flow:** Upload PDF resume (max 3MB) or paste text → Paste JD (max 6000 chars) → Generate report.
- **Report:** Match score (0–100), explanation, missing/partial skills, up to 5 improved bullets, tailored summary.
- **Scoring:** Deterministic (40% keyword, 30% critical skills, 20% experience, 10% soft) + LLM explanation.
- **Cost control:** JD/Resume extraction with cheap model; scoring in backend; explanation with medium; bullet rewrite & summary with premium on small context only.
