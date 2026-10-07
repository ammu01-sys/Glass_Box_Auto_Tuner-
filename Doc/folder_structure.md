# Glass Box Project Folder Structure

This file documents the project directory tree structure for Phase 1: Foundation Setup.

```text
glassbox/
├── .gitignore
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py
│   │   ├── db/
│   │   │   ├── init_db.py
│   │   │   └── models.py
│   │   ├── models/
│   │   │   ├── schemas.py
│   │   │   └── __init__.py
│   │   ├── routers/
│   │   │   ├── eda.py
│   │   │   ├── explain.py
│   │   │   ├── export.py
│   │   │   ├── preprocess.py
│   │   │   ├── train.py
│   │   │   ├── tune.py
│   │   │   ├── upload.py
│   │   │   └── __init__.py
│   │   ├── services/
│   │   │   ├── auto_tuner.py
│   │   │   ├── code_exporter.py
│   │   │   ├── eda_engine.py
│   │   │   ├── model_trainer.py
│   │   │   ├── preprocessing.py
│   │   │   ├── xai_engine.py
│   │   │   └── __init__.py
│   │   └── templates/
│   │       └── .gitkeep
│   ├── data/
│   └── tests/
│       ├── test_placeholder.py
│       └── __init__.py
├── Doc/
│   ├── PHASE_1_Foundation_Setup.md
│   ├── PHASE_2_Data_Preprocessing.md
│   ├── PHASE_3_EDA_Engine.md
│   ├── PHASE_4_AutoML_Tuning.md
│   ├── PHASE_5_Explainable_AI.md
│   ├── PHASE_6_Dashboard_Innovation.md
│   ├── PHASE_7_Testing_Deployment.md
│   └── PROJECT_BRAIN.md
└── frontend/
    ├── .gitignore
    ├── .oxlintrc.json
    ├── Dockerfile
    ├── index.html
    ├── package-lock.json
    ├── package.json
    ├── README.md
    ├── vite.config.js
    ├── public/
    │   ├── favicon.svg
    │   └── icons.svg
    └── src/
        ├── App.css
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── api/
        │   └── .gitkeep
        ├── assets/
        │   ├── hero.png
        │   ├── react.svg
        │   └── vite.svg
        └── components/
            ├── EDADashboard.jsx
            ├── ExportButton.jsx
            ├── Leaderboard.jsx
            ├── LossLandscape3D.jsx
            ├── TuningSliders.jsx
            ├── UploadPanel.jsx
            └── XAIPanel.jsx
```
