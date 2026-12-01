import json
import uuid
from typing import Optional, List, Dict, Any
import pandas as pd
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db.init_db import get_db
from app.db.models import DatasetModel, ExperimentModel
from app.services.auto_tuner import tune_top_models, quick_evaluate_model, evaluate_loss_landscape
from app.services.model_trainer import save_model
from app.services.preprocessing import split_data

router = APIRouter(prefix="/api", tags=["tune"])


class TuneRequest(BaseModel):
    dataset_id: str
    target_col: str
    n_trials: int = 30


class QuickTuneRequest(BaseModel):
    dataset_id: str
    target_col: str
    model_name: str
    params: dict


class LossLandscapeRequest(BaseModel):
    dataset_id: str
    target_col: str
    model_name: str
    param_x: Optional[str] = None
    param_y: Optional[str] = None
    x_values: Optional[List[Any]] = None
    y_values: Optional[List[Any]] = None
    fixed_params: Optional[Dict[str, Any]] = None
    optuna_trials: Optional[List[Dict[str, Any]]] = None


@router.post("/tune")
def tune(req: TuneRequest, db: Session = Depends(get_db)):
    dataset = db.query(DatasetModel).filter(DatasetModel.id == req.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    if not dataset.cleaned_path:
        raise HTTPException(status_code=400, detail="Run preprocessing and training first")

    experiments = (
        db.query(ExperimentModel)
        .filter(ExperimentModel.session_id == dataset.session_id)
        .all()
    )
    if not experiments:
        raise HTTPException(status_code=400, detail="Run training first before tuning")

    df = pd.read_csv(dataset.cleaned_path)
    split = split_data(df, req.target_col, dataset.task_type)
    X_train = split["X_train"]
    y_train = split["y_train"]

    primary = "accuracy" if dataset.task_type == "classification" else "r2"
    leaderboard = []
    for exp in experiments:
        try:
            metrics = json.loads(exp.cv_mean_json) if exp.cv_mean_json else {}
        except Exception:
            metrics = {}
        leaderboard.append({
            "model_name": exp.model_name,
            "cv_primary": metrics.get(primary, 0),
        })
    leaderboard.sort(key=lambda x: x["cv_primary"], reverse=True)

    tuning_results = tune_top_models(leaderboard, X_train, y_train, dataset.task_type, req.n_trials)

    result_summaries = []
    best_name = None
    best_score = -1

    for result in tuning_results:
        save_model(result["tuned_model"], req.dataset_id, result["model_name"] + "_tuned")

        for exp in experiments:
            if exp.model_name == result["model_name"]:
                exp.hyperparams_json = json.dumps(result["best_params"])
                exp.metrics_json = json.dumps({"best_score": result["best_score"]})
                break

        db.commit()

        result_summaries.append({
            "model_name": result["model_name"],
            "baseline_score": result["baseline_score"],
            "best_score": result["best_score"],
            "improvement": result["improvement"],
            "best_params": result["best_params"],
            "n_trials": result["n_trials"],
            "trial_count": len(result["trial_history"]),
            "trial_history": result["trial_history"],
            "tunable": result.get("tunable", True),
        })

        if result["best_score"] > best_score:
            best_score = result["best_score"]
            best_name = result["model_name"]

    return {
        "status": "ok",
        "dataset_id": req.dataset_id,
        "task_type": dataset.task_type,
        "target_column": req.target_col,
        "n_trials": req.n_trials,
        "tuning_results": result_summaries,
        "best_tuned_model": best_name,
        "best_tuned_score": best_score,
    }


@router.post("/tune/quick-tune")
@router.post("/quick-tune")
def quick_tune(req: QuickTuneRequest, db: Session = Depends(get_db)):
    dataset = db.query(DatasetModel).filter(DatasetModel.id == req.dataset_id).first()
    if not dataset or not dataset.cleaned_path:
        raise HTTPException(status_code=404, detail="Cleaned dataset not found")

    df = pd.read_csv(dataset.cleaned_path)
    split = split_data(df, req.target_col, dataset.task_type)
    
    evaluation = quick_evaluate_model(
        req.model_name,
        req.params,
        split["X_train"],
        split["y_train"],
        dataset.task_type
    )

    return {
        "status": "ok",
        "dataset_id": req.dataset_id,
        "model_name": req.model_name,
        "params": req.params,
        **evaluation
    }


@router.post("/tune/loss-landscape")
@router.post("/loss-landscape")
def loss_landscape(req: LossLandscapeRequest, db: Session = Depends(get_db)):
    dataset = db.query(DatasetModel).filter(DatasetModel.id == req.dataset_id).first()
    if not dataset or not dataset.cleaned_path:
        raise HTTPException(status_code=404, detail="Cleaned dataset not found")

    df = pd.read_csv(dataset.cleaned_path)
    split = split_data(df, req.target_col, dataset.task_type)

    landscape = evaluate_loss_landscape(
        model_name=req.model_name,
        X_train=split["X_train"],
        y_train=split["y_train"],
        task_type=dataset.task_type,
        dataset_id=req.dataset_id,
        param_x=req.param_x,
        param_y=req.param_y,
        x_values=req.x_values,
        y_values=req.y_values,
        fixed_params=req.fixed_params,
        optuna_trials=req.optuna_trials,
    )

    return {
        "dataset_id": req.dataset_id,
        "target_col": req.target_col,
        **landscape
    }
