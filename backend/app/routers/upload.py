from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session
from app.db.init_db import get_db
import pandas as pd
import uuid
import os
import io

try:
    from app.db.models import Session as SessionModel, Dataset
except ImportError:
    from app.db.models import SessionModel, DatasetModel as Dataset
    SessionModel = SessionModel

router = APIRouter(prefix="/api", tags=["upload"])

@router.post("/upload")
async def upload_file(file: UploadFile = File(...), db: Session = Depends(get_db)):
    try:
        # Validate file extension
        filename = file.filename
        ext = os.path.splitext(filename)[1].lower()
        if ext not in [".csv", ".xlsx"]:
            return JSONResponse(
                status_code=400,
                content={"status": "error", "message": "Invalid file extension. Only .csv and .xlsx are supported."}
            )

        # Read contents to check size and parse
        contents = await file.read()
        file_size = len(contents)
        MAX_SIZE = 50 * 1024 * 1024 # 50MB
        if file_size > MAX_SIZE:
            return JSONResponse(
                status_code=400,
                content={"status": "error", "message": "File size exceeds the 50MB limit."}
            )

        # Generate UUIDs
        session_id = str(uuid.uuid4())
        dataset_id = str(uuid.uuid4())

        # Determine target directory and save path
        # Check if running from root or backend folder
        if os.path.basename(os.getcwd()) == "backend":
            target_dir = "data/raw"
        else:
            target_dir = "backend/data/raw"

        os.makedirs(target_dir, exist_ok=True)
        saved_path = os.path.join(target_dir, f"{dataset_id}_{filename}")
        
        with open(saved_path, "wb") as f:
            f.write(contents)

        # Parse with Pandas
        if ext == ".csv":
            df = pd.read_csv(io.BytesIO(contents))
        else:
            df = pd.read_excel(io.BytesIO(contents))

        rows = len(df)
        columns = list(df.columns)
        column_count = len(columns)

        # Handle NaN values in first 5 rows to ensure JSON compliance
        df_preview = df.head(5).where(pd.notnull(df), None)
        preview = df_preview.to_dict(orient="records")

        # Calculate missing summary (only > 0)
        missing_counts = df.isna().sum().to_dict()
        missing_summary = {k: int(v) for k, v in missing_counts.items() if v > 0}

        # Save to DB
        db_session = SessionModel(
            id=session_id,
            dataset_filename=filename
        )
        db_dataset = Dataset(
            id=dataset_id,
            session_id=session_id,
            raw_path=saved_path,
            row_count=rows,
            column_count=column_count
        )

        db.add(db_session)
        db.add(db_dataset)
        db.commit()

        return {
            "status": "ok",
            "dataset_id": dataset_id,
            "session_id": session_id,
            "filename": filename,
            "rows": rows,
            "columns": columns,
            "column_count": column_count,
            "preview": preview,
            "missing_summary": missing_summary
        }

    except Exception as e:
        return JSONResponse(
            status_code=400,
            content={"status": "error", "message": f"An error occurred during upload: {str(e)}"}
        )

@router.post("/upload/demo")
async def load_demo_dataset(dataset_name: str = "titanic", db: Session = Depends(get_db)):
    try:
        demo_files = {
            "titanic": "titanic.csv",
            "california_housing": "california_housing.csv",
            "iris": "iris.csv"
        }
        target_filename = demo_files.get(dataset_name.lower(), "titanic.csv")
        
        # Search candidate locations
        candidates = [
            os.path.join("backend", "data", target_filename),
            os.path.join("data", target_filename),
            os.path.join("..", "data", target_filename)
        ]
        source_path = None
        for cand in candidates:
            if os.path.exists(cand):
                source_path = cand
                break
                
        if not source_path:
            return JSONResponse(
                status_code=404,
                content={"status": "error", "message": f"Demo dataset '{target_filename}' not found on server."}
            )

        with open(source_path, "rb") as f:
            contents = f.read()

        session_id = str(uuid.uuid4())
        dataset_id = str(uuid.uuid4())

        if os.path.basename(os.getcwd()) == "backend":
            target_dir = "data/raw"
        else:
            target_dir = "backend/data/raw"

        os.makedirs(target_dir, exist_ok=True)
        saved_path = os.path.join(target_dir, f"{dataset_id}_{target_filename}")
        
        with open(saved_path, "wb") as f:
            f.write(contents)

        df = pd.read_csv(io.BytesIO(contents))
        rows = len(df)
        columns = list(df.columns)
        column_count = len(columns)

        df_preview = df.head(5).where(pd.notnull(df), None)
        preview = df_preview.to_dict(orient="records")

        missing_counts = df.isna().sum().to_dict()
        missing_summary = {k: int(v) for k, v in missing_counts.items() if v > 0}

        db_session = SessionModel(
            id=session_id,
            dataset_filename=f"[Demo] {target_filename}"
        )
        db_dataset = Dataset(
            id=dataset_id,
            session_id=session_id,
            raw_path=saved_path,
            row_count=rows,
            column_count=column_count
        )

        db.add(db_session)
        db.add(db_dataset)
        db.commit()

        return {
            "status": "ok",
            "dataset_id": dataset_id,
            "session_id": session_id,
            "filename": f"[Demo] {target_filename}",
            "rows": rows,
            "columns": columns,
            "column_count": column_count,
            "preview": preview,
            "missing_summary": missing_summary,
            "is_demo": True
        }
    except Exception as e:
        return JSONResponse(
            status_code=400,
            content={"status": "error", "message": f"Error loading demo dataset: {str(e)}"}
        )
