# Glass Box — Persistence, Auth & Landing Page Roadmap

This document outlines the architecture, database structure, and step-by-step implementation plan for:
1. **State Persistence (Auto-Save on Refresh / Back Navigation)**
2. **User Authentication & Database Architecture**
3. **Professional Dark Landing Page & App Routing**
4. **Saved Project History & Session Resumption**

---

## 1. Problem Statement: Why Data Disappears on Refresh

### Root Cause
React's `useState` resides solely in the browser's temporary working memory (RAM). When you press **Refresh (F5)** or reload the browser, the browser wipes its in-memory state, resetting `currentStep` to `0` and all dataset variables to `null`.

### The Solution: Hybrid Persistence Strategy

```
┌──────────────────────────────────────────────────────────┐
│                   BROWSER (FRONTEND)                     │
│  localStorage: { datasetId, targetCol, currentStep }     │
└────────────┬─────────────────────────────────▲───────────┘
             │ On Refresh                      │ Returns
             │ GET /api/session/{datasetId}    │ Stored State
┌────────────▼─────────────────────────────────┴───────────┐
│                   BACKEND & DATABASE                     │
│  SQLite DB (glassbox.db) & models/ directory             │
│  • Dataset metadata (rows, columns, task type)           │
│  • EDA stats & correlation matrices                      │
│  • Model Leaderboard & cross-validation metrics          │
│  • Optuna tuning best hyperparameters & trial history    │
│  • Saved .pkl model pipelines                            │
└──────────────────────────────────────────────────────────┘
```

---

## 2. Database Architecture & Access Guide

### Which Database Are We Using?
We are using **SQLite** (`glassbox.db`).
- **File location:** `backend/glassbox.db`
- **Why SQLite:** It is lightweight, requires zero setup or external servers, is stored directly inside the project folder, and transitions seamlessly to PostgreSQL in production via SQLAlchemy ORM.

### What is Stored Inside the Database?

| Table Name | Description | Key Columns |
| :--- | :--- | :--- |
| `users` *(New)* | User credentials and profile data | `id`, `email`, `password_hash`, `full_name`, `created_at` |
| `sessions` | Work sessions linked to users | `id`, `user_id`, `dataset_filename`, `created_at` |
| `datasets` | Ingested datasets and file paths | `id`, `session_id`, `raw_path`, `cleaned_path`, `task_type`, `row_count`, `column_count` |
| `experiments` | Model evaluation and tuning logs | `id`, `session_id`, `model_name`, `metrics_json`, `hyperparams_json`, `is_best` |
| `reports` | Exported reports and artifacts | `id`, `session_id`, `report_type`, `file_path`, `created_at` |

---

### How to Access and View the Database (3 Easy Ways)

#### Method 1: VS Code / Antigravity IDE Extension (Easiest & Visual)
1. In the Extensions tab, install **"SQLite Viewer"** or **"Database Client"**.
2. Click on the file `backend/glassbox.db`.
3. You can click on any table (`datasets`, `experiments`, `sessions`) to view rows in a spreadsheet format.

#### Method 2: Free Desktop App (DB Browser for SQLite)
1. Download [DB Browser for SQLite](https://sqlitebrowser.org/).
2. Open `C:\Users\home\Desktop\Glass_Box\backend\glassbox.db`.
3. Browse and edit tables visually.

#### Method 3: PowerShell / Python Terminal Command
Run this command from `backend/`:
```powershell
.\venv\Scripts\python -c "from app.db.init_db import SessionLocal; from app.db.models import DatasetModel, ExperimentModel; db=SessionLocal(); print('Datasets:', db.query(DatasetModel).count(), 'Experiments:', db.query(ExperimentModel).count())"
```

---

## 3. Four-Phase Implementation Roadmap

### Phase A: Persistence & State Restoration (Zero Data Loss)
- **Frontend (`App.jsx`):**
  - Store `datasetId`, `targetCol`, and `currentStep` inside `localStorage`.
  - On page load, read `localStorage` and fetch full existing session results if present.
- **Backend API:**
  - Create endpoint `GET /api/session/{dataset_id}/state` returning complete session data (upload info, EDA results, Leaderboard scores, Tuning results, Best model).

### Phase B: User Authentication & Accounts
- **Backend:**
  - Create `UserModel` table in `app/db/models.py`.
  - Add JWT authentication routes: `POST /api/auth/register` and `POST /api/auth/login`.
  - Passwords hashed securely with `bcrypt`.
- **Frontend:**
  - Sleek login / register modal with token auto-refresh.

### Phase C: World-Class Landing Page
- **Hero Section:** High-impact dark theme header introducing the *Glass Box AutoML & EDA Workbench*.
- **3 Innovation Highlights:**
  1. 🎛️ **Real-Time Tuning Sliders:** Interactive sub-second re-scoring.
  2. 🌐 **3D Loss Landscape:** Hyperparameter optimization surface.
  3. 🚀 **Eject to Production:** 1-click standalone Python package export.
- **Interactive Workbench Entry:** "Launch Workbench" and "Try Titanic Demo Dataset" buttons.

### Phase D: Past Projects & Experiment History
- User Dashboard listing all previously uploaded datasets.
- One-click resumption of any past dataset without re-running preprocessing or training.
