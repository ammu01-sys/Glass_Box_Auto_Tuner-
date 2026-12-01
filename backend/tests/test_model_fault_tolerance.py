import pytest
import os
import copy
import pandas as pd
from unittest.mock import patch
from httpx import AsyncClient, ASGITransport
from sklearn.base import BaseEstimator, ClassifierMixin, RegressorMixin

from app.main import app
from app.services.model_trainer import (
    MODEL_REGISTRY,
    train_all_models,
    select_best_model
)
from app.services.preprocessing import preprocess, split_data


class FaultyEstimator(BaseEstimator, ClassifierMixin):
    """Estimator designed to deliberately fail during fit or cross-validation."""
    def __init__(self, random_state=42):
        self.random_state = random_state

    def fit(self, X, y=None):
        raise RuntimeError("Deliberate injection failure: Simulated hardware/memory crash")

    def predict(self, X):
        raise RuntimeError("Predict should not be reached")

    def predict_proba(self, X):
        raise RuntimeError("Predict_proba should not be reached")


class FaultyRegressor(BaseEstimator, RegressorMixin):
    """Regressor designed to deliberately fail during fit or cross-validation."""
    def __init__(self, random_state=42):
        self.random_state = random_state

    def fit(self, X, y=None):
        raise RuntimeError("Deliberate injection failure: Numerical divergence in regressor")

    def predict(self, X):
        raise RuntimeError("Predict should not be reached")


@pytest.fixture
def titanic_data():
    path = "data/titanic.csv"
    if not os.path.exists(path):
        path = "backend/data/titanic.csv"
    raw_df = pd.read_csv(path)
    prep = preprocess(raw_df, "Survived")
    split = split_data(prep["df"], "Survived", "classification")
    return split["X_train"], split["y_train"]


@pytest.fixture
def ca_housing_data():
    path = "data/california_housing.csv"
    if not os.path.exists(path):
        path = "backend/data/california_housing.csv"
    raw_df = pd.read_csv(path)
    prep = preprocess(raw_df, "MedHouseVal")
    split = split_data(prep["df"], "MedHouseVal", "regression")
    return split["X_train"], split["y_train"]


def test_train_all_models_isolated_failure(titanic_data):
    """
    Verify that injecting a failure into one classification model:
    1. Catches the exception without interrupting the remaining models.
    2. Returns status: 'failed', empty cv_metrics, null train_score, and error message for the faulty model.
    3. Successfully trains and evaluates the remaining models with intact metrics.
    """
    X_train, y_train = titanic_data

    # Temporarily replace 'svm' with the FaultyEstimator
    original_registry = copy.deepcopy(MODEL_REGISTRY["classification"])
    try:
        MODEL_REGISTRY["classification"]["svm"] = (FaultyEstimator, {"random_state": 42})
        results = train_all_models(X_train, y_train, "classification")

        assert len(results) == 4, f"Expected 4 model results, got {len(results)}"

        # Verify failed model
        failed_res = next((r for r in results if r["model_name"] == "svm"), None)
        assert failed_res is not None, "Failed model 'svm' not found in results"
        assert failed_res["status"] == "failed"
        assert "Deliberate injection failure" in failed_res["error"]
        assert failed_res["cv_metrics"] == {}
        assert failed_res["train_score"] is None
        assert failed_res["is_overfitting"] is False
        assert failed_res["model_object"] is None

        # Verify other 3 models succeeded and retained their metrics
        successful_models = [r for r in results if r["model_name"] != "svm"]
        assert len(successful_models) == 3
        for m in successful_models:
            assert m["status"] == "success"
            assert m["error"] is None
            assert m["model_object"] is not None
            assert "accuracy" in m["cv_metrics"]
            assert "f1_weighted" in m["cv_metrics"]
            assert "roc_auc_ovr" in m["cv_metrics"]
            assert isinstance(m["train_score"], float)
            assert m["train_score"] > 0.0

        # Verify best model selection ignores the failed model
        best = select_best_model(results, "classification")
        assert best is not None
        assert best["model_name"] != "svm"
        assert best["status"] == "success"
        assert best["is_best"] is True
    finally:
        MODEL_REGISTRY["classification"] = original_registry


def test_regression_isolated_failure(ca_housing_data):
    """
    Verify fault isolation in regression models on California Housing dataset.
    """
    X_train, y_train = ca_housing_data

    original_registry = copy.deepcopy(MODEL_REGISTRY["regression"])
    try:
        MODEL_REGISTRY["regression"]["decision_tree"] = (FaultyRegressor, {"random_state": 42})
        results = train_all_models(X_train, y_train, "regression")

        assert len(results) == 2
        dt_res = next(r for r in results if r["model_name"] == "decision_tree")
        lr_res = next(r for r in results if r["model_name"] == "linear_regression")

        # Decision tree failed
        assert dt_res["status"] == "failed"
        assert "Numerical divergence in regressor" in dt_res["error"]
        assert dt_res["cv_metrics"] == {}
        assert dt_res["train_score"] is None
        assert dt_res["is_overfitting"] is False

        # Linear regression succeeded
        assert lr_res["status"] == "success"
        assert lr_res["error"] is None
        assert "r2" in lr_res["cv_metrics"]
        assert "neg_root_mean_squared_error" in lr_res["cv_metrics"]
        assert lr_res["train_score"] > 0.5
    finally:
        MODEL_REGISTRY["regression"] = original_registry


def test_all_models_failed_explicit_handling(titanic_data):
    """
    Verify behavior when all models in the registry fail:
    1. Returns structured failed records for every model without crashing.
    2. select_best_model returns None safely.
    """
    X_train, y_train = titanic_data

    original_registry = copy.deepcopy(MODEL_REGISTRY["classification"])
    try:
        for m in MODEL_REGISTRY["classification"]:
            MODEL_REGISTRY["classification"][m] = (FaultyEstimator, {"random_state": 42})

        results = train_all_models(X_train, y_train, "classification")
        assert len(results) == 4
        for r in results:
            assert r["status"] == "failed"
            assert r["cv_metrics"] == {}
            assert r["train_score"] is None
            assert r["is_overfitting"] is False
            assert "Deliberate injection failure" in r["error"]

        best = select_best_model(results, "classification")
        assert best is None
    finally:
        MODEL_REGISTRY["classification"] = original_registry


@pytest.mark.anyio
async def test_api_partial_leaderboard_on_model_failure():
    """
    Verify that the /api/train endpoint returns a 200 OK with partial leaderboard results
    when one model fails, properly populating the failed_models list.
    """
    titanic_path = "data/titanic.csv"
    if not os.path.exists(titanic_path):
        titanic_path = "backend/data/titanic.csv"

    with open(titanic_path, "rb") as f:
        file_content = f.read()

    original_registry = copy.deepcopy(MODEL_REGISTRY["classification"])
    try:
        # Inject fault into decision_tree
        MODEL_REGISTRY["classification"]["decision_tree"] = (FaultyEstimator, {"random_state": 42})

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            upload_resp = await ac.post("/api/upload", files={"file": ("titanic.csv", file_content, "text/csv")})
            assert upload_resp.status_code == 200
            dataset_id = upload_resp.json()["dataset_id"]

            prep_resp = await ac.post("/api/preprocess", json={"dataset_id": dataset_id, "target_col": "Survived"})
            assert prep_resp.status_code == 200

            # Execute training
            train_resp = await ac.post("/api/train", json={"dataset_id": dataset_id, "target_col": "Survived"})
            assert train_resp.status_code == 200

            train_json = train_resp.json()
            assert train_json["status"] == "ok"
            assert train_json["models_trained"] == 3
            assert train_json["models_failed"] == 1

            # Leaderboard contains the 3 successful models
            leaderboard = train_json["leaderboard"]
            assert len(leaderboard) == 3
            for item in leaderboard:
                assert item["status"] == "success"
                assert item["error"] is None
                assert item["model_name"] != "decision_tree"
                assert item["cv_accuracy"] is not None

            # failed_models contains decision_tree with failure details
            failed_models = train_json["failed_models"]
            assert len(failed_models) == 1
            assert failed_models[0]["model_name"] == "decision_tree"
            assert failed_models[0]["status"] == "failed"
            assert "Deliberate injection failure" in failed_models[0]["error"]
            assert failed_models[0]["train_score"] is None
            assert failed_models[0]["cv_metrics"] == {}

            # Best model is chosen among the successful ones
            assert train_json["best_model"] in ["logistic_regression", "random_forest", "svm"]
            assert train_json["best_score"] > 0.7
    finally:
        MODEL_REGISTRY["classification"] = original_registry


@pytest.mark.anyio
async def test_api_all_models_failed_explicit_error():
    """
    Verify that when all models fail, the API explicitly handles the failure
    and returns HTTP 500 with a detailed failure summary.
    """
    titanic_path = "data/titanic.csv"
    if not os.path.exists(titanic_path):
        titanic_path = "backend/data/titanic.csv"

    with open(titanic_path, "rb") as f:
        file_content = f.read()

    original_registry = copy.deepcopy(MODEL_REGISTRY["classification"])
    try:
        for m in MODEL_REGISTRY["classification"]:
            MODEL_REGISTRY["classification"][m] = (FaultyEstimator, {"random_state": 42})

        async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as ac:
            upload_resp = await ac.post("/api/upload", files={"file": ("titanic.csv", file_content, "text/csv")})
            assert upload_resp.status_code == 200
            dataset_id = upload_resp.json()["dataset_id"]

            prep_resp = await ac.post("/api/preprocess", json={"dataset_id": dataset_id, "target_col": "Survived"})
            assert prep_resp.status_code == 200

            # Execute training with all models failing
            train_resp = await ac.post("/api/train", json={"dataset_id": dataset_id, "target_col": "Survived"})
            assert train_resp.status_code == 500

            detail = train_resp.json()["detail"]
            assert "All candidate models failed during training" in detail["message"]
            assert detail["models_failed"] == 4
            assert len(detail["failed_models"]) == 4
            for fm in detail["failed_models"]:
                assert fm["status"] == "failed"
                assert "Deliberate injection failure" in fm["error"]
    finally:
        MODEL_REGISTRY["classification"] = original_registry

