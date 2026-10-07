# PHASE 4 — AutoML Training & Auto-Tuning Module

**Maps to proposal timeline:** September–October 2026 (Auto-Tuner / Optuna integration)
**Goal:** Train multiple candidate models automatically, rank them on a leaderboard, then use Optuna to squeeze better performance out of the top 2 before declaring a winner.

This is the technical heart of the project — budget the most time here.

---

## Step-by-step

### 4.1 Define the common model interface
Every model must be wrapped the same way so the leaderboard and tuner can treat them identically:
```python
MODEL_REGISTRY = {
    "classification": {
        "logistic_regression": LogisticRegression,
        "decision_tree": DecisionTreeClassifier,
        "random_forest": RandomForestClassifier,
        "knn": KNeighborsClassifier,
        "svm": SVC,
    },
    "regression": {
        "linear_regression": LinearRegression,
        "decision_tree": DecisionTreeRegressor,
        "random_forest": RandomForestRegressor,
    },
}
```
This is exactly what makes the system "auto" — adding a 6th classification model later means adding one line here, not rewriting the training loop.

### 4.2 Training loop with cross-validation
```python
from sklearn.model_selection import cross_validate

def train_all(X_train, y_train, task_type):
    results = {}
    scoring = ["accuracy", "f1_weighted"] if task_type == "classification" else \
              ["neg_root_mean_squared_error", "r2"]

    for name, ModelClass in MODEL_REGISTRY[task_type].items():
        model = ModelClass(random_state=42) if "random_state" in ModelClass().get_params() else ModelClass()
        scores = cross_validate(model, X_train, y_train, cv=5, scoring=scoring)
        model.fit(X_train, y_train)  # fit on full train set for later use

        results[name] = {
            "model": model,
            "cv_mean": {m: scores[f"test_{m}"].mean() for m in scoring},
            "cv_std": {m: scores[f"test_{m}"].std() for m in scoring},
        }
    return results
```

### 4.3 Leaderboard ranking
Sort by primary metric (accuracy/F1 for classification, RMSE/R² for regression), descending — but flag overfitting by also comparing train vs. test accuracy and warning if the gap exceeds 10%, per your own risk register.

### 4.4 Optuna tuning on the top 2
```python
import optuna

def tune_model(model_name, X_train, y_train, task_type, n_trials=30):
    def objective(trial):
        if model_name == "random_forest":
            params = {
                "n_estimators": trial.suggest_int("n_estimators", 50, 300),
                "max_depth": trial.suggest_int("max_depth", 2, 20),
                "min_samples_split": trial.suggest_int("min_samples_split", 2, 10),
            }
            ModelClass = RandomForestClassifier if task_type == "classification" else RandomForestRegressor
            model = ModelClass(random_state=42, **params)
        # ... add elif branches per model type

        scores = cross_validate(model, X_train, y_train, cv=5,
                                 scoring="f1_weighted" if task_type == "classification" else "r2")
        return scores["test_score"].mean()

    study = optuna.create_study(direction="maximize")
    study.optimize(objective, n_trials=n_trials)
    return study  # study.trials holds every attempt — this feeds the 3D loss landscape in Phase 6
```
**Important:** keep every `study.trials` result, not just the best one. The 3D loss landscape visualization in Phase 6 needs the *entire* search history (hyperparameter combo → score for every trial), not just the winner.

### 4.5 Final model selection
After tuning, re-run cross-validation on the tuned top-2 and pick whichever wins on the primary metric. This satisfies your "Hyperparameter Benchmarking: compares default vs. Optuna-tuned metrics" testing requirement automatically — store both numbers and show the improvement delta in the UI ("Tuning improved F1 by +4.2%") since that's a genuinely compelling thing to show a panel.

---

## Done When

- [ ] All 5 classification models and 2–3 regression models train successfully on the respective benchmark datasets.
- [ ] Leaderboard correctly ranks models and flags any with >10% train/test accuracy gap.
- [ ] Optuna tuning runs on top-2 models and the result is provably better (or equal) to the untuned baseline.
- [ ] `study.trials` history is persisted (not discarded) for use in Phase 6's 3D visualization.
- [ ] Model artifacts saved via `joblib` with consistent naming (`{session_id}_{model_name}.pkl`).
