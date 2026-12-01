import pytest
from fastapi.testclient import TestClient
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

def test_preprocess_flow():
    client = TestClient(app)
    
    # 1. Upload the titanic.csv file to get a dataset_id
    titanic_path = "data/titanic.csv"
    if not os.path.exists(titanic_path):
        titanic_path = "../data/titanic.csv"
        
    assert os.path.exists(titanic_path), f"titanic.csv not found at {titanic_path}"
    
    with open(titanic_path, "rb") as f:
        file_content = f.read()
        
    upload_response = client.post(
        "/api/upload",
        files={"file": ("titanic.csv", file_content, "text/csv")}
    )
    assert upload_response.status_code == 200
    upload_json = upload_response.json()
    dataset_id = upload_json["dataset_id"]
    
    # 2. Call the preprocess endpoint
    preprocess_response = client.post(
        "/api/preprocess",
        json={
            "dataset_id": dataset_id,
            "target_col": "Survived"
        }
    )
    assert preprocess_response.status_code == 200
    preprocess_json = preprocess_response.json()
    
    # 3. Assertions on the response structure and values
    assert preprocess_json["status"] == "ok"
    assert preprocess_json["dataset_id"] == dataset_id
    assert preprocess_json["task_type"] == "classification"
    assert preprocess_json["original_shape"] == [891, 12]
    
    # Cleaned rows can be 891 (0 duplicates) or 889 (2 duplicates) depending on the CSV file version
    cleaned_rows = preprocess_json["cleaned_shape"][0]
    assert cleaned_rows in [891, 889]
    assert preprocess_json["cleaned_shape"][1] in [8, 9]
    
    assert preprocess_json["train_size"] + preprocess_json["test_size"] == cleaned_rows
    assert preprocess_json["target_column"] == "Survived"
    
    # Ensure outlier_flags has Age and Fare
    assert "Age" in preprocess_json["outlier_flags"]
    assert "Fare" in preprocess_json["outlier_flags"]
    
    # Ensure logs exist
    assert len(preprocess_json["log"]) > 0
    assert any("Imputed" in log for log in preprocess_json["log"])
    assert any("One-hot encoded" in log for log in preprocess_json["log"])

    # 4. Verify DB record is updated
    db = SessionLocal()
    try:
        dataset_record = db.query(DatasetModel).filter(DatasetModel.id == dataset_id).first()
        assert dataset_record is not None
        assert dataset_record.cleaned_path is not None
        assert dataset_record.task_type == "classification"
        
        # Verify physical file exists at cleaned_path
        cleaned_file = dataset_record.cleaned_path
        if cleaned_file.startswith("data/"):
            cleaned_file = os.path.join(".", cleaned_file)
        elif cleaned_file.startswith("backend/"):
            cleaned_file = cleaned_file.replace("backend/", "")
            
        assert os.path.exists(cleaned_file), f"Cleaned file not found at {cleaned_file}"
        
        # Verify columns of cleaned CSV file
        df_cleaned = pd.read_csv(cleaned_file)
        assert df_cleaned.shape in [(cleaned_rows, 8), (cleaned_rows, 9)]
    finally:
        db.close()
