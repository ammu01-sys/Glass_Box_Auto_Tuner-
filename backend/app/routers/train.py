from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
import numpy as np
import pandas as pd
import uuid
import json

from app.db.init_db import get_db
from app.db.models import DatasetModel, ExperimentModel
from app.services.model_trainer import train_all_models, select_best_model, save_model
from app.services.preprocessing import split_data

router = APIRouter()


class TrainRequest(BaseModel):
    dataset_id: str
    target_col: str


@router.post("/api/train")
def train_models(req: TrainRequest, db: Session = Depends(get_db)):
    dataset = db.query(DatasetModel).filter(DatasetModel.id == req.dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    if not dataset.cleaned_path:
        raise HTTPException(status_code=400, detail="No cleaned data available")

    df = pd.read_csv(dataset.cleaned_path)
    task_type = dataset.task_type

    split = split_data(df, req.target_col, task_type)
    X_train = split["X_train"]
    y_train = split["y_train"]

    results = train_all_models(X_train, y_train, task_type)
    successful_results = [r for r in results if r.get("status") == "success"]
    failed_results = [r for r in results if r.get("status") == "failed"]

    # Explicit handling of all-models-failed scenario
    if not successful_results:
        failed_summary = [
            {
                "model_name": r["model_name"],
                "status": "failed",
                "cv_metrics": {},
                "train_score": None,
                "is_overfitting": False,
                "error": r.get("error", "Unknown error")
            }
            for r in failed_results
        ]
        raise HTTPException(
            status_code=500,
            detail={
                "message": "All candidate models failed during training",
                "models_trained": 0,
                "models_failed": len(failed_results),
                "failed_models": failed_summary
            }
        )

    best = select_best_model(successful_results, task_type)
    primary = "accuracy" if task_type == "classification" else "r2"

    leaderboard = []
    for r in sorted(successful_results, key=lambda x: x["cv_mean"].get(primary, -float("inf")), reverse=True):
        rank = len(leaderboard) + 1

        if r.get("model_object"):
            save_model(r["model_object"], req.dataset_id, r["model_name"])

        experiment = ExperimentModel(
            id=str(uuid.uuid4()),
            session_id=dataset.session_id,
            model_name=r["model_name"],
            metrics_json=json.dumps(r["cv_mean"]),
            hyperparams_json=json.dumps(r["hyperparams"]),
            cv_mean_json=json.dumps(r["cv_mean"]),
            cv_std_json=json.dumps(r["cv_std"]),
            is_best=r.get("is_best", False),
        )
        db.add(experiment)

        leaderboard.append({
            "rank": rank,
            "model_name": r["model_name"],
            "status": "success",
            "error": None,
            "cv_accuracy": r["cv_mean"].get("accuracy"),
            "cv_f1": r["cv_mean"].get("f1_weighted"),
            "cv_roc_auc": r["cv_mean"].get("roc_auc_ovr"),
            "cv_rmse": r["cv_mean"].get("neg_root_mean_squared_error"),
            "cv_r2": r["cv_mean"].get("r2"),
            "cv_std": float(np.mean(list(r["cv_std"].values()))) if r.get("cv_std") else 0.0,
            "train_score": r["train_score"],
            "is_overfitting": r["is_overfitting"],
            "is_best": r.get("is_best", False),
        })

    failed_models_list = []
    for r in failed_results:
        failed_models_list.append({
            "model_name": r["model_name"],
            "status": "failed",
            "cv_metrics": {},
            "train_score": None,
            "is_overfitting": False,
            "error": r.get("error", "Unknown error")
        })

    db.commit()

    return {
        "status": "ok",
        "dataset_id": req.dataset_id,
        "task_type": task_type,
        "target_column": req.target_col,
        "models_trained": len(successful_results),
        "models_failed": len(failed_results),
        "leaderboard": leaderboard,
        "failed_models": failed_models_list,
        "best_model": best["model_name"] if best else None,
        "best_score": best["cv_mean"][primary] if best else None,
    }
