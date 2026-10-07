import os
import json
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.db.init_db import get_db
from app.db.models import SessionModel, DatasetModel, ExperimentModel
from app.services.eda_engine import (
    generate_summary,
    correlation_matrix,
    distribution_data,
    target_analysis,
    data_quality_score,
    detect_task_type
)

router = APIRouter(prefix="/api/session", tags=["session"])

def resolve_file_path(path):
    if not path:
        return None
    if os.path.exists(path):
        return path
    if path.startswith("backend/"):
        alt = path[len("backend/"):]
    else:
        alt = os.path.join("backend", path)
    if os.path.exists(alt):
        return alt
    return None

@router.get("/history")
def get_session_history(db: Session = Depends(get_db)):
    """Returns all past datasets and training sessions for the project history drawer."""
    try:
        datasets = db.query(DatasetModel).order_by(DatasetModel.created_at.desc()).all()
        history = []
        for ds in datasets:
            sess = db.query(SessionModel).filter(SessionModel.id == ds.session_id).first()
            experiments = db.query(ExperimentModel).filter(ExperimentModel.session_id == ds.session_id).all()
            
            best_model_name = None
            best_score = None
            primary_metric = "accuracy" if ds.task_type == "classification" else "r2"
            
            for exp in experiments:
                if exp.is_best:
                    best_model_name = exp.model_name
                try:
                    m = json.loads(exp.metrics_json) if exp.metrics_json else {}
                    score = m.get(primary_metric) or m.get("best_score")
                    if score is not None and (best_score is None or score > best_score):
                        best_score = score
                        if not best_model_name:
                            best_model_name = exp.model_name
                except Exception:
                    pass

            history.append({
                "dataset_id": ds.id,
                "session_id": ds.session_id,
                "filename": sess.dataset_filename if sess else "dataset.csv",
                "row_count": ds.row_count,
                "column_count": ds.column_count,
                "task_type": ds.task_type,
                "created_at": ds.created_at.isoformat() if ds.created_at else None,
                "models_trained": len(experiments),
                "best_model": best_model_name,
                "best_score": round(best_score, 4) if best_score is not None else None,
                "has_cleaned": bool(ds.cleaned_path and resolve_file_path(ds.cleaned_path))
            })
        return {"status": "ok", "history": history}
    except Exception as e:
        return {"status": "error", "message": str(e), "history": []}


@router.get("/{dataset_id}/state")
def get_session_state(dataset_id: str, target_col: str = Query(default=None), db: Session = Depends(get_db)):
    """Returns complete state for state hydration on browser refresh."""
    dataset = db.query(DatasetModel).filter(DatasetModel.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail=f"Dataset {dataset_id} not found")

    session = db.query(SessionModel).filter(SessionModel.id == dataset.session_id).first()
    raw_resolved = resolve_file_path(dataset.raw_path)
    cleaned_resolved = resolve_file_path(dataset.cleaned_path) if dataset.cleaned_path else None

    # Load column names & basic preview
    columns = []
    rows = dataset.row_count
    if raw_resolved and os.path.exists(raw_resolved):
        try:
            if raw_resolved.endswith(".csv"):
                df_raw = pd.read_csv(raw_resolved, nrows=5)
            else:
                df_raw = pd.read_excel(raw_resolved, nrows=5)
            columns = list(df_raw.columns)
        except Exception:
            pass

    # Infer target column
    selected_target = target_col
    if not selected_target and columns:
        selected_target = columns[-1]

    # Reconstruct EDA Data if cleaned CSV exists
    eda_data = None
    if cleaned_resolved and os.path.exists(cleaned_resolved):
        try:
            df_cleaned = pd.read_csv(cleaned_resolved)
            task_type = dataset.task_type or detect_task_type(df_cleaned, selected_target)
            
            summary = generate_summary(df_cleaned)
            correlation = correlation_matrix(df_cleaned)
            distributions = distribution_data(df_cleaned)
            target_analysis_res = target_analysis(df_cleaned, selected_target, task_type) if selected_target in df_cleaned.columns else None
            quality = data_quality_score(df_cleaned)

            eda_data = {
                "status": "ok",
                "dataset_id": dataset_id,
                "task_type": task_type,
                "target_column": selected_target,
                "summary": summary,
                "correlation": correlation,
                "distributions": distributions,
                "target_analysis": target_analysis_res,
                "quality_score": quality
            }
        except Exception as e:
            print(f"[SessionState] EDA reconstruction error: {e}")

    # Reconstruct Leaderboard
    experiments = db.query(ExperimentModel).filter(ExperimentModel.session_id == dataset.session_id).all()
    leaderboard = []
    best_model_name = None
    best_score = None
    primary = "accuracy" if dataset.task_type == "classification" else "r2"

    if experiments:
        for exp in experiments:
            try:
                cv_mean = json.loads(exp.cv_mean_json) if exp.cv_mean_json else {}
                cv_std = json.loads(exp.cv_std_json) if exp.cv_std_json else {}
                hyperparams = json.loads(exp.hyperparams_json) if exp.hyperparams_json else {}
            except Exception:
                cv_mean, cv_std, hyperparams = {}, {}, {}

            score = cv_mean.get(primary)
            if exp.is_best:
                best_model_name = exp.model_name
                best_score = score

            leaderboard.append({
                "model_name": exp.model_name,
                "cv_accuracy": cv_mean.get("accuracy"),
                "cv_f1": cv_mean.get("f1_weighted"),
                "cv_roc_auc": cv_mean.get("roc_auc_ovr"),
                "cv_rmse": cv_mean.get("neg_root_mean_squared_error"),
                "cv_r2": cv_mean.get("r2"),
                "cv_std": float(sum(cv_std.values()) / len(cv_std)) if cv_std else 0.0,
                "train_score": cv_mean.get(primary, 0.0),
                "is_overfitting": False,
                "is_best": exp.is_best,
                "hyperparams": hyperparams
            })

        # Sort leaderboard
        leaderboard.sort(
            key=lambda x: (x.get("cv_accuracy") or x.get("cv_r2") or 0),
            reverse=True
        )
        for idx, item in enumerate(leaderboard):
            item["rank"] = idx + 1

        if not best_model_name and leaderboard:
            best_model_name = leaderboard[0]["model_name"]
            best_score = leaderboard[0].get("cv_accuracy") or leaderboard[0].get("cv_r2")

    return {
        "status": "ok",
        "dataset_id": dataset.id,
        "session_id": dataset.session_id,
        "filename": session.dataset_filename if session else "dataset.csv",
        "rows": dataset.row_count,
        "columns": columns,
        "column_count": dataset.column_count,
        "task_type": dataset.task_type,
        "target_column": selected_target,
        "has_cleaned": bool(cleaned_resolved),
        "eda_data": eda_data,
        "leaderboard": leaderboard if leaderboard else None,
        "best_model": best_model_name,
        "best_score": best_score,
        "models_trained": len(experiments)
    }
