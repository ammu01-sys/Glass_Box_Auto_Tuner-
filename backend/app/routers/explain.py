from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.db.init_db import get_db
from app.db.models import DatasetModel, ExperimentModel
from app.services.xai_engine import (
    generate_shap_explanation,
    generate_lime_explanation,
    load_model
)
from app.services.preprocessing import split_data
import pandas as pd
from typing import Optional

router = APIRouter(prefix="/api", tags=["explain"])


@router.get("/explain/{dataset_id}")
def explain_model(
    dataset_id: str,
    model_name: Optional[str] = None,
    instance_idx: int = 0,
    target_col: Optional[str] = None,
    db: Session = Depends(get_db)
):
    dataset = db.query(DatasetModel).filter(DatasetModel.id == dataset_id).first()
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    if not dataset.cleaned_path:
        raise HTTPException(status_code=400, detail="No cleaned data available")

    # Clean query parameter if passed as Query object
    clean_model_name = None
    if isinstance(model_name, str) and model_name.strip():
        clean_model_name = model_name.strip()

    clean_target_col = None
    if isinstance(target_col, str) and target_col.strip():
        clean_target_col = target_col.strip()

    # Find the experiment record in DB
    experiment = None
    if clean_model_name:
        experiment = (
            db.query(ExperimentModel)
            .filter(
                ExperimentModel.session_id == dataset.session_id,
                ExperimentModel.model_name == clean_model_name
            )
            .first()
        )
    
    if not experiment:
        experiment = (
            db.query(ExperimentModel)
            .filter(
                ExperimentModel.session_id == dataset.session_id,
                ExperimentModel.is_best == True
            )
            .first()
        )

    if not experiment:
        experiment = (
            db.query(ExperimentModel)
            .filter(ExperimentModel.session_id == dataset.session_id)
            .first()
        )

    if not experiment:
        raise HTTPException(status_code=404, detail="No trained experiments found for this dataset. Please train models first.")

    target_model = clean_model_name if clean_model_name else experiment.model_name

    df = pd.read_csv(dataset.cleaned_path)
    actual_target = clean_target_col if (clean_target_col and clean_target_col in df.columns) else df.columns[-1]

    split = split_data(df, actual_target, dataset.task_type)
    X_train = split["X_train"]
    X_test = split["X_test"]

    # Try loading tuned model first, then fallback to baseline model
    model = None
    model_name_used = target_model
    try:
        model = load_model(dataset_id, f"{target_model}_tuned")
        model_name_used = f"{target_model}_tuned"
    except FileNotFoundError:
        try:
            model = load_model(dataset_id, target_model)
            model_name_used = target_model
        except FileNotFoundError:
            raise HTTPException(status_code=404, detail=f"Model artifact for '{target_model}' not found on disk.")

    safe_instance_idx = max(0, min(int(instance_idx), len(X_test) - 1))

    shap_result = generate_shap_explanation(
        model, target_model, X_train, X_test, instance_idx=safe_instance_idx
    )

    lime_result = generate_lime_explanation(
        model, X_train, X_test, dataset.task_type, instance_idx=safe_instance_idx
    )

    return {
        "status": "ok",
        "dataset_id": dataset_id,
        "model_name": model_name_used,
        "base_model": target_model,
        "task_type": dataset.task_type,
        "target_column": actual_target,
        "instance_idx": safe_instance_idx,
        "total_test_instances": len(X_test),
        "shap": shap_result,
        "lime": lime_result
    }
