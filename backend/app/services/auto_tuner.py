import optuna
import numpy as np
from sklearn.linear_model import LogisticRegression, LinearRegression
from sklearn.tree import DecisionTreeClassifier, DecisionTreeRegressor
from sklearn.ensemble import RandomForestClassifier
from sklearn.svm import SVC
from sklearn.model_selection import cross_val_score, cross_validate
from sklearn.pipeline import Pipeline
from sklearn.metrics import accuracy_score, r2_score

from app.services.preprocessing import identify_feature_types, build_preprocessor

optuna.logging.set_verbosity(optuna.logging.WARNING)

MODEL_CLASSES = {
    "logistic_regression": LogisticRegression,
    "decision_tree": DecisionTreeClassifier,
    "random_forest": RandomForestClassifier,
    "svm": SVC,
    "linear_regression": LinearRegression,
    "decision_tree_regressor": DecisionTreeRegressor,
}

SEARCH_SPACES = {
    "logistic_regression": {
        "C": ("float", 0.01, 10.0),
        "max_iter": ("int", 100, 1000),
    },
    "decision_tree": {
        "max_depth": ("int", 2, 20),
        "min_samples_split": ("int", 2, 10),
    },
    "random_forest": {
        "n_estimators": ("int", 50, 300),
        "max_depth": ("int", 2, 20),
        "min_samples_split": ("int", 2, 10),
    },
    "svm": {
        "C": ("float", 0.01, 10.0),
        "gamma": ("float", 0.001, 1.0),
    },
    "linear_regression": {},
    "decision_tree_regressor": {
        "max_depth": ("int", 2, 20),
        "min_samples_split": ("int", 2, 10),
    },
}

_EVALUATION_CACHE = {}
_OPTUNA_STUDY_CACHE = {}

LANDSCAPE_CONFIGS = {
    "decision_tree": {
        "param_x": "max_depth",
        "param_y": "min_samples_split",
        "label_x": "Max Depth",
        "label_y": "Min Samples Split",
        "values_x": [2, 4, 6, 8, 12, 16],
        "values_y": [2, 4, 6, 8, 10],
        "fixed_params": {},
    },
    "random_forest": {
        "param_x": "n_estimators",
        "param_y": "max_depth",
        "label_x": "Number of Trees",
        "label_y": "Max Depth",
        "values_x": [20, 50, 100, 150, 200],
        "values_y": [2, 4, 6, 8, 12],
        "fixed_params": {"min_samples_split": 2},
    },
    "logistic_regression": {
        "param_x": "C",
        "param_y": "max_iter",
        "label_x": "Regularization C",
        "label_y": "Max Iterations",
        "values_x": [0.01, 0.1, 0.5, 1.0, 5.0, 10.0],
        "values_y": [100, 250, 500, 750, 1000],
        "fixed_params": {},
    },
    "svm": {
        "param_x": "C",
        "param_y": "gamma",
        "label_x": "Penalty C",
        "label_y": "Kernel Gamma",
        "values_x": [0.05, 0.2, 1.0, 3.0, 6.0, 10.0],
        "values_y": [0.001, 0.01, 0.05, 0.1, 0.5],
        "fixed_params": {},
    },
    "decision_tree_regressor": {
        "param_x": "max_depth",
        "param_y": "min_samples_split",
        "label_x": "Max Depth",
        "label_y": "Min Samples Split",
        "values_x": [3, 6, 9, 12, 16],
        "values_y": [2, 4, 8, 12, 16],
        "fixed_params": {},
    },
}

AVAILABLE_AXES = {
    "decision_tree": [
        {"name": "max_depth", "label": "Max Depth", "default_values": [2, 4, 6, 8, 12, 16]},
        {"name": "min_samples_split", "label": "Min Samples Split", "default_values": [2, 4, 6, 8, 10]},
    ],
    "random_forest": [
        {"name": "n_estimators", "label": "Number of Trees", "default_values": [20, 50, 100, 150, 200]},
        {"name": "max_depth", "label": "Max Depth", "default_values": [2, 4, 6, 8, 12]},
        {"name": "min_samples_split", "label": "Min Samples Split", "default_values": [2, 4, 6, 8, 10]},
    ],
    "logistic_regression": [
        {"name": "C", "label": "Regularization C", "default_values": [0.01, 0.1, 0.5, 1.0, 5.0, 10.0]},
        {"name": "max_iter", "label": "Max Iterations", "default_values": [100, 250, 500, 750, 1000]},
    ],
    "svm": [
        {"name": "C", "label": "Penalty C", "default_values": [0.05, 0.2, 1.0, 3.0, 6.0, 10.0]},
        {"name": "gamma", "label": "Kernel Gamma", "default_values": [0.001, 0.01, 0.05, 0.1, 0.5]},
    ],
    "decision_tree_regressor": [
        {"name": "max_depth", "label": "Max Depth", "default_values": [3, 6, 9, 12, 16]},
        {"name": "min_samples_split", "label": "Min Samples Split", "default_values": [2, 4, 8, 12, 16]},
    ],
}


def build_model_pipeline(model_name: str, params: dict, numeric_cols: list, categorical_cols: list, task_type: str = "classification") -> Pipeline:
    preprocessor = build_preprocessor(numeric_cols, categorical_cols)
    if task_type == "regression" and model_name in ("decision_tree", "decision_tree_regressor"):
        ModelClass = DecisionTreeRegressor
    else:
        ModelClass = MODEL_CLASSES.get(model_name, DecisionTreeClassifier)
    model = ModelClass(**params)
    return Pipeline(steps=[
        ('preprocessor', preprocessor),
        ('model', model)
    ])


def get_baseline_score(model_name, X_train, y_train, task_type, numeric_cols, categorical_cols):
    defaults = {}
    if model_name == "logistic_regression":
        defaults = {"max_iter": 1000, "random_state": 42}
    elif model_name in ("decision_tree", "random_forest", "decision_tree_regressor"):
        defaults = {"random_state": 42}
    elif model_name == "svm":
        defaults = {"probability": True, "random_state": 42}

    pipeline = build_model_pipeline(model_name, defaults, numeric_cols, categorical_cols, task_type=task_type)
    scoring = "accuracy" if task_type == "classification" else "r2"
    scores = cross_val_score(pipeline, X_train, y_train, cv=5, scoring=scoring)
    return float(scores.mean())


def tune_model(model_name, X_train, y_train, task_type, n_trials=30):
    numeric_cols, categorical_cols = identify_feature_types(X_train)
    baseline = get_baseline_score(model_name, X_train, y_train, task_type, numeric_cols, categorical_cols)
    search_space = SEARCH_SPACES.get(model_name, {})

    # If a model has no hyperparameters (e.g. linear_regression), skip Optuna
    if not search_space:
        pipeline = build_model_pipeline(model_name, {}, numeric_cols, categorical_cols, task_type=task_type)
        pipeline.fit(X_train, y_train)
        return {
            "model_name": model_name,
            "best_params": {},
            "best_score": round(baseline, 6),
            "baseline_score": round(baseline, 6),
            "improvement": 0,
            "n_trials": 0,
            "trial_history": [],
            "tuned_model": pipeline,
            "tunable": False,
        }

    scoring = "accuracy" if task_type == "classification" else "r2"

    def objective(trial):
        params = {}
        for param_name, config in search_space.items():
            if config[0] == "int":
                params[param_name] = trial.suggest_int(param_name, config[1], config[2])
            elif config[0] == "float":
                params[param_name] = trial.suggest_float(param_name, config[1], config[2], log=True)
            elif config[0] == "categorical":
                params[param_name] = trial.suggest_categorical(param_name, config[1])

        try:
            if model_name in ("logistic_regression", "decision_tree", "random_forest", "svm", "decision_tree_regressor"):
                params["random_state"] = 42
            if model_name == "svm":
                params["probability"] = True
            
            pipeline = build_model_pipeline(model_name, params, numeric_cols, categorical_cols, task_type=task_type)
            scores = cross_val_score(pipeline, X_train, y_train, cv=5, scoring=scoring)
            return float(scores.mean())
        except Exception:
            return baseline

    study = optuna.create_study(direction="maximize")
    study.optimize(objective, n_trials=n_trials)

    best_params = study.best_params.copy()
    if model_name in ("logistic_regression", "decision_tree", "random_forest", "svm", "decision_tree_regressor"):
        best_params["random_state"] = 42
    if model_name == "svm":
        best_params["probability"] = True

    best_pipeline = build_model_pipeline(model_name, best_params, numeric_cols, categorical_cols, task_type=task_type)
    best_pipeline.fit(X_train, y_train)

    trial_history = [
        {
            "trial_number": t.number + 1,
            "params": t.params,
            "score": round(t.value, 6) if t.value is not None else None,
        }
        for t in study.trials
        if t.value is not None
    ]

    _OPTUNA_STUDY_CACHE[model_name] = trial_history

    return {
        "model_name": model_name,
        "best_params": study.best_params,
        "best_score": round(study.best_value, 6),
        "baseline_score": round(baseline, 6),
        "improvement": round(study.best_value - baseline, 6),
        "n_trials": n_trials,
        "trial_history": trial_history,
        "tuned_model": best_pipeline,
        "tunable": True,
    }


def tune_top_models(leaderboard, X_train, y_train, task_type, n_trials=30):
    results = []
    # Tune top 2 models from leaderboard (works for 2 regression models)
    for entry in leaderboard[:2]:
        result = tune_model(entry["model_name"], X_train, y_train, task_type, n_trials)
        results.append(result)
    return results


def quick_evaluate_model(model_name: str, params: dict, X_train, y_train, task_type: str = "classification"):
    """
    Sub-second evaluation of specific model hyperparameters with 5-fold CV for Real-Time Sliders.
    """
    numeric_cols, categorical_cols = identify_feature_types(X_train)
    clean_params = params.copy()
    if model_name in ("logistic_regression", "decision_tree", "random_forest", "svm", "decision_tree_regressor"):
        clean_params["random_state"] = 42
    if model_name == "svm":
        clean_params["probability"] = True

    pipeline = build_model_pipeline(model_name, clean_params, numeric_cols, categorical_cols, task_type=task_type)
    scoring = ["accuracy", "f1_weighted"] if task_type == "classification" else ["r2"]

    cv_results = cross_validate(pipeline, X_train, y_train, cv=5, scoring=scoring, return_train_score=False)
    
    pipeline.fit(X_train, y_train)
    if task_type == "classification":
        train_score = float(accuracy_score(y_train, pipeline.predict(X_train)))
        cv_acc = float(np.mean(cv_results["test_accuracy"]))
        cv_f1 = float(np.mean(cv_results["test_f1_weighted"]))
        cv_std = float(np.std(cv_results["test_accuracy"]))
        is_overfitting = bool((train_score - cv_acc) > 0.1)
        return {
            "cv_score": cv_acc,
            "cv_accuracy": cv_acc,
            "cv_f1": cv_f1,
            "cv_std": cv_std,
            "train_score": train_score,
            "is_overfitting": is_overfitting
        }
    else:
        train_score = float(r2_score(y_train, pipeline.predict(X_train)))
        cv_r2 = float(np.mean(cv_results["test_r2"]))
        cv_std = float(np.std(cv_results["test_r2"]))
        is_overfitting = bool((train_score - cv_r2) > 0.1)
        return {
            "cv_score": cv_r2,
            "cv_accuracy": None,
            "cv_f1": None,
            "cv_std": cv_std,
            "train_score": train_score,
            "is_overfitting": is_overfitting
        }


def evaluate_loss_landscape(
    model_name: str,
    X_train,
    y_train,
    task_type: str = "classification",
    dataset_id: str = None,
    param_x: str = None,
    param_y: str = None,
    x_values: list = None,
    y_values: list = None,
    fixed_params: dict = None,
    optuna_trials: list = None
):
    """
    Evaluates real model performance across a regular grid of actual hyperparameter combinations
    using the fold-safe preprocessing pipeline and leak-free 5-fold cross validation.
    Zero synthetic or interpolated values.
    """
    if model_name not in LANDSCAPE_CONFIGS:
        return {
            "status": "ok",
            "tunable": False,
            "model_name": model_name,
            "message": f"Model '{model_name}' has no tunable 3D hyperparameter surface."
        }

    config = LANDSCAPE_CONFIGS[model_name]
    param_x = param_x or config["param_x"]
    param_y = param_y or config["param_y"]
    label_x = config.get("label_x", param_x)
    label_y = config.get("label_y", param_y)

    if not x_values:
        x_values = config["values_x"]
    if not y_values:
        y_values = config["values_y"]

    resolved_fixed = config.get("fixed_params", {}).copy()
    if fixed_params:
        resolved_fixed.update(fixed_params)

    numeric_cols, categorical_cols = identify_feature_types(X_train)
    scoring = "accuracy" if task_type == "classification" else "r2"

    grid_evaluations = []
    surface_matrix = []
    cache_hits = 0
    total_evaluations = 0

    best_point = None
    min_score = float("inf")
    max_score = float("-inf")

    for xv in x_values:
        row_scores = []
        for yv in y_values:
            point_params = resolved_fixed.copy()
            point_params[param_x] = xv
            point_params[param_y] = yv

            if model_name in ("logistic_regression", "decision_tree", "random_forest", "svm", "decision_tree_regressor"):
                point_params["random_state"] = 42
            if model_name == "svm":
                point_params["probability"] = True

            if param_x in ("n_estimators", "max_depth", "min_samples_split", "max_iter"):
                point_params[param_x] = int(xv)
            if param_y in ("n_estimators", "max_depth", "min_samples_split", "max_iter"):
                point_params[param_y] = int(yv)

            total_evaluations += 1
            cache_key = (dataset_id, model_name, task_type, tuple(sorted(point_params.items())))
            if cache_key in _EVALUATION_CACHE:
                score = _EVALUATION_CACHE[cache_key]
                cache_hits += 1
            else:
                pipeline = build_model_pipeline(model_name, point_params, numeric_cols, categorical_cols, task_type=task_type)
                scores = cross_val_score(pipeline, X_train, y_train, cv=5, scoring=scoring)
                score = round(float(np.mean(scores)), 6)
                _EVALUATION_CACHE[cache_key] = score

            row_scores.append(score)
            eval_record = {
                "x": xv,
                "y": yv,
                "score": score,
                "params": point_params
            }
            grid_evaluations.append(eval_record)

            if score > max_score:
                max_score = score
                best_point = eval_record
            if score < min_score:
                min_score = score

        surface_matrix.append(row_scores)

    trials_to_project = optuna_trials or _OPTUNA_STUDY_CACHE.get(model_name, [])
    projected_optuna = []
    valid_scores = [tr["score"] for tr in trials_to_project if tr.get("score") is not None]
    highest_optuna_score = max(valid_scores) if valid_scores else None

    for t in trials_to_project:
        p = t.get("params", {})
        if param_x in p and param_y in p and t.get("score") is not None:
            projected_optuna.append({
                "trial_number": t.get("trial_number", 0),
                "x": p[param_x],
                "y": p[param_y],
                "score": t["score"],
                "params": p,
                "is_best": (t["score"] == highest_optuna_score)
            })

    return {
        "status": "ok",
        "tunable": True,
        "model_name": model_name,
        "task_type": task_type,
        "metric_name": "Accuracy" if task_type == "classification" else "R²",
        "param_x": param_x,
        "param_y": param_y,
        "label_x": label_x,
        "label_y": label_y,
        "x_values": x_values,
        "y_values": y_values,
        "grid": grid_evaluations,
        "surface_matrix": surface_matrix,
        "optuna_trials": projected_optuna,
        "min_score": min_score,
        "max_score": max_score,
        "best_point": best_point,
        "total_evaluations": total_evaluations,
        "cache_hits": cache_hits,
        "available_axes": AVAILABLE_AXES.get(model_name, []),
    }

