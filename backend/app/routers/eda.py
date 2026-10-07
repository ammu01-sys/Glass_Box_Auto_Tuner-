from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
import pandas as pd
import os
from fastapi.responses import JSONResponse

from app.db.init_db import get_db
try:
    from app.db.models import Dataset
except ImportError:
    from app.db.models import DatasetModel as Dataset

from app.services.eda_engine import (
    generate_summary,
    correlation_matrix,
    distribution_data,
    target_analysis,
    data_quality_score,
    detect_task_type
)

router = APIRouter(prefix="/api", tags=["eda"])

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

@router.get("/eda/{dataset_id}")
async def get_eda(
    dataset_id: str,
    target_col: str = Query(default=None, description="Target column name e.g. Survived"),
    db: Session = Depends(get_db)
):
    try:
        # 1. Look up dataset record in DB by dataset_id
        dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
        if not dataset:
            return JSONResponse(
                status_code=404,
                content={"status": "error", "message": f"Dataset with ID {dataset_id} not found."}
            )

        if not dataset.cleaned_path:
            return JSONResponse(
                status_code=400,
                content={"status": "error", "message": "Run preprocessing first"}
            )

        # Resolve path
        resolved_cleaned = resolve_file_path(dataset.cleaned_path)
        if not resolved_cleaned or not os.path.exists(resolved_cleaned):
            return JSONResponse(
                status_code=400,
                content={"status": "error", "message": "Run preprocessing first"}
            )

        # 2. Load cleaned CSV from cleaned_path
        df_cleaned = pd.read_csv(resolved_cleaned)

        # 4. Get target_col from query parameter or default to the last column name
        if not target_col or target_col not in df_cleaned.columns:
            target_col = df_cleaned.columns[-1]

        # Get task type
        task_type = dataset.task_type or detect_task_type(df_cleaned, target_col)

        # 5. Call all 5 functions from eda_engine
        summary = generate_summary(df_cleaned)
        correlation = correlation_matrix(df_cleaned)
        distributions = distribution_data(df_cleaned)
        target_analysis_res = target_analysis(df_cleaned, target_col, task_type)
        quality = data_quality_score(df_cleaned)

        return {
            "status": "ok",
            "dataset_id": dataset_id,
            "task_type": task_type,
            "target_column": target_col,
            "summary": summary,
            "correlation": correlation,
            "distributions": distributions,
            "target_analysis": target_analysis_res,
            "quality_score": quality
        }

    except Exception as e:
        return JSONResponse(
            status_code=400,
            content={"status": "error", "message": f"An error occurred during EDA: {str(e)}"}
        )
