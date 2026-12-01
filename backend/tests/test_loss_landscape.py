import pytest
import os
import sys
import pandas as pd
import numpy as np
from sklearn.model_selection import cross_val_score

from app.db.init_db import init_db, SessionLocal
from app.db.models import DatasetModel
from app.services.auto_tuner import (
    evaluate_loss_landscape,
    build_model_pipeline,
    LANDSCAPE_CONFIGS
)
from app.services.preprocessing import preprocess, split_data, identify_feature_types


@pytest.fixture(scope="module", autouse=True)
def setup_db():
    init_db()
    yield


@pytest.fixture
def titanic_train():
    path = "data/titanic.csv"
    if not os.path.exists(path):
        path = "backend/data/titanic.csv"
    raw_df = pd.read_csv(path)
    prep = preprocess(raw_df, "Survived")
    split = split_data(prep["df"], "Survived", "classification")
    return split["X_train"], split["y_train"]


@pytest.fixture
def ca_housing_train():
    path = "data/california_housing.csv"
    if not os.path.exists(path):
        path = "backend/data/california_housing.csv"
    raw_df = pd.read_csv(path)
    prep = preprocess(raw_df, "MedHouseVal")
    split = split_data(prep["df"], "MedHouseVal", "regression")
    return split["X_train"], split["y_train"]


def test_evaluate_loss_landscape_decision_tree_titanic(titanic_train):
    X_train, y_train = titanic_train
    res = evaluate_loss_landscape(
        model_name="decision_tree",
        X_train=X_train,
        y_train=y_train,
        task_type="classification",
        x_values=[2, 4, 6],
        y_values=[2, 4, 6]
    )

    assert res["status"] == "ok"
    assert res["tunable"] is True
    assert res["model_name"] == "decision_tree"
    assert res["metric_name"] == "Accuracy"
    assert res["total_evaluations"] == 9
    assert len(res["surface_matrix"]) == 3
    assert len(res["surface_matrix"][0]) == 3
    assert res["min_score"] <= res["max_score"]
    assert res["best_point"] is not None

    # Independent mathematical verification of 1 sample point
    num_cols, cat_cols = identify_feature_types(X_train)
    p = build_model_pipeline("decision_tree", {"max_depth": 4, "min_samples_split": 4, "random_state": 42}, num_cols, cat_cols, "classification")
    recalc = round(float(np.mean(cross_val_score(p, X_train, y_train, cv=5, scoring="accuracy"))), 6)
    # Point at index x=4 (idx 1), y=4 (idx 1)
    matrix_val = res["surface_matrix"][1][1]
    assert abs(matrix_val - recalc) < 1e-6


def test_evaluate_loss_landscape_ca_housing_regression(ca_housing_train):
    X_train, y_train = ca_housing_train
    res = evaluate_loss_landscape(
        model_name="decision_tree_regressor",
        X_train=X_train,
        y_train=y_train,
        task_type="regression",
        x_values=[3, 6],
        y_values=[4, 8]
    )

    assert res["status"] == "ok"
    assert res["tunable"] is True
    assert res["metric_name"] == "R²"
    assert res["total_evaluations"] == 4
    assert len(res["surface_matrix"]) == 2
    assert len(res["surface_matrix"][0]) == 2
    assert res["max_score"] > 0.5


def test_evaluate_loss_landscape_non_tunable(titanic_train):
    X_train, y_train = titanic_train
    res = evaluate_loss_landscape(
        model_name="linear_regression",
        X_train=X_train,
        y_train=y_train,
        task_type="classification"
    )

    assert res["status"] == "ok"
    assert res["tunable"] is False
    assert "no tunable" in res["message"].lower()


def test_evaluate_loss_landscape_caching(titanic_train):
    X_train, y_train = titanic_train
    res1 = evaluate_loss_landscape(
        model_name="decision_tree",
        X_train=X_train,
        y_train=y_train,
        task_type="classification",
        dataset_id="test_cache_ds",
        x_values=[2, 4],
        y_values=[2, 4]
    )
    assert res1["total_evaluations"] == 4

    res2 = evaluate_loss_landscape(
        model_name="decision_tree",
        X_train=X_train,
        y_train=y_train,
        task_type="classification",
        dataset_id="test_cache_ds",
        x_values=[2, 4],
        y_values=[2, 4]
    )
    assert res2["total_evaluations"] == 4
    assert res2["cache_hits"] == 4

