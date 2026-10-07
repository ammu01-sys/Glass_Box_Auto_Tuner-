# PHASE 1 — Foundation & Architecture Setup

**Maps to proposal timeline:** April–May 2026 (Planning & Requirements, Research & System Design)
**Goal:** A running skeleton — empty but wired together — where the frontend can talk to the backend, the backend can talk to the database, and Docker can bring the whole thing up with one command.

---

## Prerequisites

- Python 3.10+, Node.js 18+, Docker Desktop, Git installed.
- GitHub repo created for version control.

---

## Step-by-step

### 1.1 Initialize the repo
```bash
mkdir glassbox && cd glassbox
git init
mkdir backend frontend
```
Create the folder structure exactly as laid out in `00_PROJECT_BRAIN.md` section 8 — this saves you from messy refactors in Phase 4 onward when services multiply.

### 1.2 Backend skeleton
```bash
cd backend
python -m venv venv
source venv/bin/activate   # venv\Scripts\activate on Windows
pip install fastapi uvicorn pandas numpy scikit-learn python-multipart
pip freeze > requirements.txt
```
Create `app/main.py`:
```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Glass Box Auto-Tuner & EDA Engine")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health():
    return {"status": "ok"}
```
Run it: `uvicorn app.main:app --reload`. Visit `localhost:8000/docs` — this is the FastAPI auto-generated API contract documentation the proposal asks for; you get it for free, screenshot it for your SRS.

### 1.3 Frontend skeleton
```bash
cd ../frontend
npx create-react-app . --template cra-template
npm install axios chart.js react-chartjs-2 three @react-three/fiber tailwindcss
```
Wire a basic fetch to `/health` in `App.jsx` to confirm the two tiers talk to each other.

### 1.4 Database schema (SQLite for dev)
Tables you need from day one:
- `sessions` (id, created_at, dataset_filename)
- `datasets` (id, session_id, raw_path, cleaned_path, task_type)
- `experiments` (id, session_id, model_name, metrics_json, hyperparams_json, is_best)
- `reports` (id, session_id, report_path, created_at)

Use SQLAlchemy or raw `sqlite3` — don't over-engineer this for FYP-I, you swap to PostgreSQL later by changing one connection string if you use an ORM.

### 1.5 API contract (write this down now)
Draft the endpoint list before writing logic — this is what your "Module Interaction Overview" section needs:
```
POST /upload          → returns dataset_id
POST /preprocess       → returns cleaned dataset summary
GET  /eda/{dataset_id} → returns stats + chart data
POST /train             → returns leaderboard
POST /tune               → returns tuned model metrics
GET  /explain/{model_id} → returns SHAP/LIME data
GET  /export/{model_id}  → returns downloadable .py/.zip
GET  /report/{session_id} → returns PDF/Excel
```

### 1.6 Docker skeleton
`backend/Dockerfile`:
```dockerfile
FROM python:3.10-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```
`docker-compose.yml` at repo root:
```yaml
version: "3.9"
services:
  backend:
    build: ./backend
    ports: ["8000:8000"]
  frontend:
    build: ./frontend
    ports: ["3000:3000"]
```
Don't worry about the production Nginx/PostgreSQL setup yet — that belongs in Phase 7.

---

## Deliverables (matches your FYP-I "Design Approved" milestone)

- SRS document drafted.
- DFD Level 0 & Level 1 diagrams finalized (you already have these in the proposal — formalize them).
- UML use case diagram finalized.
- API contract documented (auto-generated via `/docs` plus a written summary).
- Empty-but-wired repo: `docker-compose up` brings up both frontend and backend with a working health check.

## Done When

- [ ] `docker-compose up` starts both containers without errors.
- [ ] Frontend successfully fetches `/health` from backend and displays "OK".
- [ ] Database tables created and confirmed via a test insert/query.
- [ ] API contract document committed to repo.
- [ ] Git repo has a clean initial commit with `.gitignore` (exclude `venv/`, `node_modules/`, `*.pkl`, `*.db`).
