import os
import numpy as np
import joblib
from sklearn.linear_model import LogisticRegression, LinearRegression
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
from sklearn.ensemble import RandomForestClassifier, RandomForestRegressor
from sklearn.neighbors import KNeighborsClassifier
from sklearn.svm import SVC
from sklearn.model_selection import cross_validate
from sklearn.pipeline import Pipeline
from sklearn.metrics import accuracy_score, r2_score

from app.services.preprocessing import identify_feature_types, build_preprocessor

MODEL_REGISTRY = {
    "classification": {
        "logistic_regression": (LogisticRegression, {"max_iter": 1000, "random_state": 42}),
        "decision_tree": (DecisionTreeClassifier, {"random_state": 42}),
        "random_forest": (RandomForestClassifier, {"n_estimators": 100, "random_state": 42}),
        "knn": (KNeighborsClassifier, {"n_neighbors": 5}),
        "svm": (SVC, {"probability": True, "random_state": 42}),
    },
    "regression": {
        "linear_regression": (LinearRegression, {}),
        "decision_tree": (DecisionTreeRegressor, {"random_state": 42}),
        "random_forest": (RandomForestRegressor, {"n_estimators": 100, "random_state": 42}),
    },
}

SCORING = {
    "classification": ["accuracy", "f1_weighted", "roc_auc_ovr"],
    "regression": ["neg_root_mean_squared_error", "r2"],
}


def create_model_pipeline(model_name: str, params: dict, numeric_cols: list, categorical_cols: list, task_type: str = "classification") -> Pipeline:
    """
    Construct a leak-free scikit-learn Pipeline with ColumnTransformer and the specified estimator.
    """
    preprocessor = build_preprocessor(numeric_cols, categorical_cols)
    model_cls = MODEL_REGISTRY[task_type][model_name][0]
    model = model_cls(**params)
    return Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('model', model)
    ])


def train_all_models(X_train, y_train, task_type):
    results = []
    registry = MODEL_REGISTRY[task_type]
    scoring = SCORING[task_type]
    numeric_cols, categorical_cols = identify_feature_types(X_train)

    for model_name, (model_cls, default_params) in registry.items():
        pipeline = create_model_pipeline(model_name, default_params, numeric_cols, categorical_cols, task_type)

        # 5-fold cross-validation with fold-isolated preprocessing (imputation + scaling + encoding inside each fold)
        cv_results = cross_validate(
            pipeline, X_train, y_train,
            cv=5, scoring=scoring, return_train_score=False,
        )

        cv_mean = {}
        cv_std = {}
        for metric in scoring:
            key = f"test_{metric}"
            cv_mean[metric] = float(np.mean(cv_results[key]))
            cv_std[metric] = float(np.std(cv_results[key]))

        # Fit the entire pipeline on X_train for artifact persistence and evaluation
        pipeline.fit(X_train, y_train)

        if task_type == "classification":
            preds = pipeline.predict(X_train)
            train_score = float(accuracy_score(y_train, preds))
        else:
            preds = pipeline.predict(X_train)
            train_score = float(r2_score(y_train, preds))

        primary_metric = "accuracy" if task_type == "classification" else "r2"
        is_overfitting = bool((train_score - cv_mean[primary_metric]) > 0.1)

        results.append({
            "model_name": model_name,
            "model_object": pipeline,
            "task_type": task_type,
            "cv_mean": cv_mean,
            "cv_std": cv_std,
            "train_score": float(train_score),
            "is_overfitting": is_overfitting,
            "hyperparams": default_params,
            "numeric_cols": numeric_cols,
            "categorical_cols": categorical_cols,
        })

    return results


def select_best_model(results, task_type):
    primary_metric = "accuracy" if task_type == "classification" else "r2"
    best = max(results, key=lambda r: r["cv_mean"][primary_metric])
    best["is_best"] = True
    return best


def save_model(model_object, dataset_id, model_name):
    # Resolve directory relative to backend or root
    if os.path.basename(os.getcwd()) == "backend":
        models_dir = os.path.join("data", "models")
    else:
        models_dir = os.path.join("backend", "data", "models")
    os.makedirs(models_dir, exist_ok=True)
    path = os.path.join(models_dir, f"{dataset_id}_{model_name}.pkl")
    joblib.dump(model_object, path)
    return path
