from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session
import pandas as pd
import os

from app.db.init_db import get_db
from app.services.preprocessing import preprocess, split_data

try:
    from app.db.models import Dataset
except ImportError:
    from app.db.models import DatasetModel as Dataset

router = APIRouter(prefix="/api", tags=["preprocess"])

class PreprocessRequest(BaseModel):
    dataset_id: str
    target_col: str

@router.post("/preprocess")
async def preprocess_endpoint(request: PreprocessRequest, db: Session = Depends(get_db)):
    try:
        # 1. Look up dataset record in DB by dataset_id
        dataset = db.query(Dataset).filter(Dataset.id == request.dataset_id).first()
        if not dataset:
            return JSONResponse(
                status_code=404,
                content={"status": "error", "message": f"Dataset with ID {request.dataset_id} not found."}
            )

        # 2. Load the raw CSV/Excel file from dataset.raw_path
        raw_path = dataset.raw_path
        if not os.path.exists(raw_path):
            # Check alternative run location paths (root vs backend folder execution)
            if raw_path.startswith("backend/"):
                alternative_path = raw_path[len("backend/"):]
            else:
                alternative_path = os.path.join("backend", raw_path)
            
            if os.path.exists(alternative_path):
                raw_path = alternative_path
            else:
                return JSONResponse(
                    status_code=400,
                    content={"status": "error", "message": f"Raw dataset file could not be found at {dataset.raw_path}."}
                )

        ext = os.path.splitext(raw_path)[1].lower()
        if ext == ".csv":
            df = pd.read_csv(raw_path)
        else:
            df = pd.read_excel(raw_path)

        original_shape = [len(df), len(df.columns)]

        # 3. Call preprocess(df, target_col) from services
        preprocess_result = preprocess(df, request.target_col)
        df_cleaned = preprocess_result["df"]
        log_steps = preprocess_result["log"]
        outlier_flags = preprocess_result["outlier_flags"]
        task_type = preprocess_result["task_type"]

        cleaned_shape = [len(df_cleaned), len(df_cleaned.columns)]

        # 4. Save cleaned DataFrame to backend/data/cleaned/{dataset_id}_cleaned.csv
        if os.path.basename(os.getcwd()) == "backend":
            cleaned_dir = "data/cleaned"
            db_cleaned_path = f"data/cleaned/{request.dataset_id}_cleaned.csv"
        else:
            cleaned_dir = "backend/data/cleaned"
            db_cleaned_path = f"backend/data/cleaned/{request.dataset_id}_cleaned.csv"

        os.makedirs(cleaned_dir, exist_ok=True)
        cleaned_file_path = os.path.join(cleaned_dir, f"{request.dataset_id}_cleaned.csv")
        df_cleaned.to_csv(cleaned_file_path, index=False)

        # 5. Call split_data() on the cleaned df
        split_result = split_data(df_cleaned, request.target_col, task_type)
        X_train = split_result["X_train"]
        X_test = split_result["X_test"]

        # 6. Update the datasets DB record
        dataset.cleaned_path = db_cleaned_path
        dataset.task_type = task_type
        
        # 7. Commit DB update
        db.commit()

        return {
            "status": "ok",
            "dataset_id": request.dataset_id,
            "task_type": task_type,
            "original_shape": original_shape,
            "cleaned_shape": cleaned_shape,
            "log": log_steps,
            "outlier_flags": outlier_flags,
            "train_size": len(X_train),
            "test_size": len(X_test),
            "feature_columns": list(X_train.columns),
            "target_column": request.target_col
        }

    except Exception as e:
        return JSONResponse(
            status_code=400,
            content={"status": "error", "message": f"An error occurred during preprocessing: {str(e)}"}
        )
