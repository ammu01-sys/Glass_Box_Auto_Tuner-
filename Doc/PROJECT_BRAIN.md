# PROJECT BRAIN — Glass Box Auto-Tuner & EDA Engine

> Read this file first, every session. It is the single source of truth for what this project is, how it's structured, and why every decision was made. If you (or an AI assistant) lose context mid-build, come back here before touching code.

---

## 1. What This Project Is

A web platform that takes a raw CSV/Excel file from a user and, with zero manual configuration, cleans it, explores it, trains 5–7 machine learning models on it, picks the best one, and then **explains in plain terms why that model made the predictions it made** — using SHAP and LIME — instead of just handing back a number.

The thesis: most AutoML tools (PyCaret, H2O, Auto-sklearn, TPOT) are "set it and forget it" black boxes. This project is "glass box" — every stage is visible, tunable in real time via sliders, and exportable as clean Python code the user owns outside the platform.

**Group:** Amna Ahmad (B-28168), Aliha Shakeel (B-28071) — University of South Asia, FYP Apr 2026–Jan 2027.

---

## 2. The Three Differentiators (this is what the viva will probe)

| Innovation | What it does | Why it's hard (and worth marks) |
|---|---|---|
| Real-Time Tuning Sliders | Drag a slider for `max_depth`, `n_estimators`, etc. and watch metrics + SHAP charts update without re-running the whole pipeline | Requires caching the trained pipeline state and re-scoring incrementally, not retraining from scratch every drag event |
| 3D Loss Landscape | Renders a WebGL surface of how performance changes across a hyperparameter grid | Requires running a grid of cross-validated scores ahead of time and serializing it as a height-map for Three.js |
| Eject to Production | Generates a standalone `.py`/`.zip` that reproduces the chosen pipeline outside the platform | Requires a Jinja2 template that's parameterized by *whatever* preprocessing + model the user ended up with, not a fixed script |

If you only have time to polish one innovation deeply for the demo, make it the sliders — it's the most interactive and easiest to show live in five minutes.

---

## 3. Tech Stack (exact, pinned-version mindset)

| Layer | Technology | Role |
|---|---|---|
| Frontend | React.js, Three.js, Chart.js, Tailwind CSS | UI, 3D viz, 2D charts, styling |
| Backend | Python 3.10+, FastAPI | API server, async pipeline orchestration |
| ML Core | Scikit-learn, Optuna, Pandas, NumPy | Models, hyperparameter search, data wrangling |
| XAI | SHAP, LIME | Model explanations |
| Viz (server-side) | Matplotlib, Seaborn, Plotly | Static EDA plots if not done client-side |
| Code Export | Jinja2 | Templated production script generation |
| Database | SQLite (dev) → PostgreSQL (prod) | Datasets, experiment logs, artifacts |
| DevOps | Git, Docker, Docker Compose | Reproducible environments |

**Why FastAPI over Flask:** the proposal lists both as options — pick FastAPI. You get async endpoints (needed for polling/streaming tuning updates), automatic OpenAPI docs (useful for your API contract documentation deliverable), and Pydantic validation for free on every uploaded dataset.

---

## 4. System Architecture

```
┌─────────────────────────────────────────────────────────┐
│  PRESENTATION TIER (React)                               │
│  Upload UI │ EDA Charts │ Leaderboard │ SHAP/LIME Tab    │
│  Tuning Sliders │ 3D Loss Surface │ Export Button        │
└───────────────────────┬───────────────────────────────────┘
                         │  REST (JSON) + polling/WebSocket
┌───────────────────────▼───────────────────────────────────┐
│  APPLICATION TIER (FastAPI)                               │
│  /upload  /preprocess  /eda  /train  /tune  /explain      │
│  /export  /report                                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐      │
│  │Preproc.  │ │EDA       │ │ML Train  │ │XAI Engine│      │
│  │Service   │ │Service   │ │+ Optuna  │ │SHAP/LIME │      │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘      │
└───────────────────────┬───────────────────────────────────┘
                         │
┌───────────────────────▼───────────────────────────────────┐
│  DATA TIER                                                 │
│  SQLite/PostgreSQL (metadata, experiment logs)             │
│  File System (uploaded datasets, model .pkl artifacts)     │
└─────────────────────────────────────────────────────────────┘
```

**Data flow, stage by stage** (this is your DFD Level 1, in words):

1. User uploads CSV/Excel → validated for size (≤50MB) and format → raw dataset stored.
2. Preprocessing service imputes missing values, drops duplicates, encodes categoricals, scales numerics → cleaned dataset.
3. EDA service computes summary stats, correlation matrix, distribution plots → insights JSON for the frontend.
4. System auto-detects classification vs. regression from the target column, trains 5 models (classification) or 2–3 (regression).
5. Auto-tuning service runs Optuna on the top 2 candidates, cross-validates, picks a winner.
6. XAI service runs SHAP (subsampled to ≤500 rows to control runtime) and LIME on the winner.
7. Dashboard renders everything; user can export a PDF/Excel report or eject the pipeline to a standalone script.

---

## 5. The 8 Functional Modules (contract for each)

| # | Module | Input | Output |
|---|---|---|---|
| 1 | Data Input | Raw CSV/Excel | Validated raw dataset |
| 2 | Preprocessing | Raw dataset | Cleaned, encoded, scaled dataset |
| 3 | EDA | Cleaned dataset | Stats, correlations, distribution plots |
| 4 | ML Training | Processed dataset | Trained model objects + metrics |
| 5 | Auto-Tuning & Selection | Multiple trained models | Best model, tuned hyperparameters |
| 6 | Explainable AI | Best model + test data | SHAP/LIME plots, feature importance |
| 7 | Dashboard | All module outputs | Interactive UI |
| 8 | Evaluation & Reporting | Model performance data | Downloadable PDF/Excel report |

---

## 6. Datasets (corrected)

| Dataset | Task | Rows | Notes |
|---|---|---|---|
| Titanic Survival | Binary classification | 891 | Kaggle standard |
| Iris | Multi-class classification | 150 | `sklearn.datasets.load_iris()` |
| **California Housing** (not Boston) | Regression | 20,640 | `sklearn.datasets.fetch_california_housing()` — Boston Housing was removed from scikit-learn 1.2+ over documented ethical issues in the data; using it will both error out on a current install and invite an uncomfortable question in your viva |

---

## 7. Evaluation Metrics

- **Classification:** Accuracy, F1 (weighted), ROC-AUC (primary); Precision, Recall, Confusion Matrix (secondary).
- **Regression:** RMSE, MAE, R² (primary); Adjusted R², residual plots (secondary).
- 5-fold stratified cross-validation, report mean ± std for every metric you put on the leaderboard.

---

## 8. Proposed Repo Structure

```
glassbox/
├── backend/
│   ├── app/
│   │   ├── __init__.py                # Clear initialization for app module
│   │   ├── main.py                    # FastAPI entrypoint
│   │   ├── db/
│   │   │   └── __init__.py
│   │   ├── models/
│   │   │   └── __init__.py            # For Pydantic validation schemas
│   │   ├── routers/
│   │   │   ├── __init__.py            # Makes routes discoverable
│   │   │   ├── upload.py
│   │   │   ├── preprocess.py
│   │   │   ├── eda.py
│   │   │   ├── train.py
│   │   │   ├── tune.py
│   │   │   ├── explain.py
│   │   │   └── export.py
│   │   └── services/
│   │       ├── __init__.py            # Makes ML core components discoverable
│   │       ├── preprocessing.py
│   │       ├── eda_engine.py
│   │       ├── model_trainer.py
│   │       ├── auto_tuner.py
│   │       ├── xai_engine.py
│   │       └── code_exporter.py
│   ├── templates/                     # Jinja2 templates for production export
│   ├── data/                          # Folder to put your downloaded titanic.csv, etc.
│   ├── tests/
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── UploadPanel.jsx
│   │   │   ├── EDADashboard.jsx
│   │   │   ├── Leaderboard.jsx
│   │   │   ├── XAIPanel.jsx
│   │   │   ├── TuningSliders.jsx
│   │   │   ├── LossLandscape3D.jsx
│   │   │   └── ExportButton.jsx
│   │   ├── api/
│   │   └── App.jsx
│   ├── package.json
│   └── Dockerfile
└── docker-compose.yml

---

## 9. Coding Conventions

- Backend: one **service** per module, routers are thin (validate → call service → return). Keep all ML logic out of route handlers so it's independently testable.
- Every endpoint returns a consistent JSON envelope: `{ "status": "ok|error", "data": {...}, "message": "" }`.
- Model artifacts saved as `.pkl` via `joblib`, named `{session_id}_{model_name}.pkl`.
- SHAP computation always subsampled to `min(500, len(test_set))` rows — this is in your own risk register, don't skip it.
- Every new model in the training module must implement a common interface (`fit`, `predict`, `get_params`) so the leaderboard and tuner can treat all 5–7 models identically — this is what makes "auto" in AutoML actually auto.

---

## 10. The 7 Build Phases (index)

1. `PHASE_1_Foundation_Setup.md` — repo, Docker, DB schema, API skeleton, React shell
2. `PHASE_2_Data_Preprocessing.md` — upload, validation, cleaning pipeline
3. `PHASE_3_EDA_Engine.md` — automated stats and visualizations
4. `PHASE_4_AutoML_Tuning.md` — multi-model training + Optuna tuning + leaderboard
5. `PHASE_5_Explainable_AI.md` — SHAP + LIME integration
6. `PHASE_6_Dashboard_Innovation.md` — full React dashboard, sliders, 3D landscape, eject-to-production
7. `PHASE_7_Testing_Deployment.md` — testing suite, Docker Compose, deployment, final docs

Each phase file is self-contained: goal, prerequisites, step-by-step tasks, deliverables, and a "done when" checklist.

---

## 11. Project Success Criteria (from proposal — your definition of done)

- Accurate results from ML models for analysis and prediction.
- Reduced manual effort through automation.
- Effective selection of the best-performing model.
- Clear, understandable AI explanations (SHAP/LIME visible for every prediction).
- User-friendly, interactive dashboard.
- Modular, scalable system architecture.

---

## 12. Known Risks (carried over from proposal, with mitigations)

| Risk | Mitigation |
|---|---|
| Poor data quality in uploads | Data quality score shown to user before training starts |
| Overfitting on small datasets | Cross-validation, regularization defaults, UI overfit warnings (>10% train/test gap) |
| SHAP timeout on large datasets | Subsample to 500 rows, run async with progress indicator |
| Scope creep | Three core modules are mandatory; everything else (auth, notifications, batch processing) is optional and deferred |
| Frontend/backend integration breakage | Document the API contract early (Phase 1) and write integration tests per sprint |

---

## 13. Glossary

- **SHAP (SHapley Additive exPlanations):** game-theoretic method assigning each feature a contribution value for a given prediction.
- **LIME (Local Interpretable Model-agnostic Explanations):** perturbs a single data point and fits a simple local model around it to explain that one prediction.
- **Optuna:** hyperparameter optimization framework using sequential search (Tree-structured Parzen Estimator by default) instead of brute-force grid search.
- **AutoML:** automated selection and tuning of ML models without manual trial-and-error.
- **Eject to Production:** exporting the platform's internal pipeline as standalone, dependency-free code the user can run anywhere.
