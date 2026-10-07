import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app
import os

@pytest.mark.anyio
async def test_upload_valid_csv():
    titanic_path = "data/titanic.csv"
    if not os.path.exists(titanic_path):
        titanic_path = "../data/titanic.csv"
        
    assert os.path.exists(titanic_path), f"titanic.csv not found at {titanic_path}"
    
    with open(titanic_path, "rb") as f:
        file_content = f.read()

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post(
            "/api/upload",
            files={"file": ("titanic.csv", file_content, "text/csv")}
        )
        
    assert response.status_code == 200
    json_data = response.json()
    assert json_data["status"] == "ok"
    assert json_data["rows"] == 891
    assert json_data["column_count"] == 12
    assert "missing_summary" in json_data
    assert "Age" in json_data["missing_summary"]
    assert json_data["missing_summary"]["Age"] == 177

@pytest.mark.anyio
async def test_upload_invalid_extension():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post(
            "/api/upload",
            files={"file": ("test.txt", b"test content", "text/plain")}
        )
    assert response.status_code == 400 or response.json().get("status") == "error"
    assert "message" in response.json()

@pytest.mark.anyio
async def test_upload_returns_preview():
    titanic_path = "data/titanic.csv"
    if not os.path.exists(titanic_path):
        titanic_path = "../data/titanic.csv"
        
    with open(titanic_path, "rb") as f:
        file_content = f.read()

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post(
            "/api/upload",
            files={"file": ("titanic.csv", file_content, "text/csv")}
        )
        
    assert response.status_code == 200
    json_data = response.json()
    assert "preview" in json_data
    assert len(json_data["preview"]) == 5
    assert "PassengerId" in json_data["preview"][0]

@pytest.mark.anyio
async def test_upload_missing_summary_excludes_clean_columns():
    titanic_path = "data/titanic.csv"
    if not os.path.exists(titanic_path):
        titanic_path = "../data/titanic.csv"
        
    with open(titanic_path, "rb") as f:
        file_content = f.read()

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
        response = await ac.post(
            "/api/upload",
            files={"file": ("titanic.csv", file_content, "text/csv")}
        )
        
    assert response.status_code == 200
    json_data = response.json()
    assert "missing_summary" in json_data
    assert "Survived" not in json_data["missing_summary"]
    assert "Pclass" not in json_data["missing_summary"]
