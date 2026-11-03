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
    },
    "linear_regression": {},
    "decision_tree_regressor": {
        "max_depth": ("int", 2, 20),
    },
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
