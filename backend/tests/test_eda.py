import pytest
from httpx import AsyncClient, ASGITransport
import os
import sys
import pandas as pd

# Ensure backend directory is in the path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from app.main import app
from app.db.init_db import init_db, SessionLocal
from app.db.models import DatasetModel

@pytest.fixture(scope="module", autouse=True)
def setup_db():
    init_db()
    yield

@pytest.mark.anyio
async def test_eda_flow():
    # 1. Upload a valid CSV file
    titanic_path = "data/titanic.csv"
    if not os.path.exists(titanic_path):
        titanic_path = "../data/titanic.csv"
        
    assert os.path.exists(titanic_path), f"titanic.csv not found at {titanic_path}"
    
    with open(titanic_path, "rb") as f:
        file_content = f.read()

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        upload_response = await ac.post(
            "/api/upload",
            files={"file": ("titanic.csv", file_content, "text/csv")}
        )
        assert upload_response.status_code == 200
        upload_json = upload_response.json()
        dataset_id = upload_json["dataset_id"]

        # 2. Preprocess the dataset
        preprocess_response = await ac.post(
            "/api/preprocess",
            json={
                "dataset_id": dataset_id,
                "target_col": "Survived"
            }
        )
        assert preprocess_response.status_code == 200
        
        # 3. Call the EDA endpoint
        eda_response = await ac.get(
            f"/api/eda/{dataset_id}?target_col=Survived"
        )
        assert eda_response.status_code == 200
        eda_json = eda_response.json()

        # 4. Assertions on the response structure
        assert eda_json["status"] == "ok"
        assert eda_json["dataset_id"] == dataset_id
        assert eda_json["task_type"] == "classification"
        
        # Check summary
        assert "summary" in eda_json
        assert "shape" in eda_json["summary"]
        assert eda_json["summary"]["shape"]["columns"] == 8
        assert "numeric_summary" in eda_json["summary"]
        assert "Age" in eda_json["summary"]["numeric_summary"]
        assert "mean" in eda_json["summary"]["numeric_summary"]["Age"]
        
        # Check correlation
        assert "correlation" in eda_json
        assert "columns" in eda_json["correlation"]
        assert "matrix" in eda_json["correlation"]
        assert len(eda_json["correlation"]["columns"]) > 0
        assert len(eda_json["correlation"]["matrix"]) == len(eda_json["correlation"]["columns"])
        
        # Check distributions
        assert "distributions" in eda_json
        assert "Age" in eda_json["distributions"]
        assert eda_json["distributions"]["Age"]["type"] == "numeric"
        assert "counts" in eda_json["distributions"]["Age"]
        assert "Sex" in eda_json["distributions"]
        assert eda_json["distributions"]["Sex"]["type"] in ("categorical", "binary")
        
        # Check target analysis
        assert "target_analysis" in eda_json
        assert eda_json["target_analysis"]["type"] == "classification"
        assert "class_distribution" in eda_json["target_analysis"]
        assert "is_imbalanced" in eda_json["target_analysis"]
        
        # Check quality score
        assert "quality_score" in eda_json
        assert "score" in eda_json["quality_score"]
        assert "breakdown" in eda_json["quality_score"]
        assert "missing_penalty" in eda_json["quality_score"]["breakdown"]
        assert "duplicate_penalty" in eda_json["quality_score"]["breakdown"]
        assert "low_variance_penalty" in eda_json["quality_score"]["breakdown"]
        assert "label" in eda_json["quality_score"]
        assert "details" in eda_json["quality_score"]
        assert eda_json["quality_score"]["score"] > 50
