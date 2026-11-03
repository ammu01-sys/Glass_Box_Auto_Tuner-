from jinja2 import Environment, FileSystemLoader
import os
import json
import zipfile
import io
from datetime import datetime

MODEL_CLASS_MAP = {
    "logistic_regression": (
        "LogisticRegression",
        "from sklearn.linear_model import LogisticRegression",
    ),
    "logistic_regression_tuned": (
        "LogisticRegression",
        "from sklearn.linear_model import LogisticRegression",
    ),
    "decision_tree": (
        "DecisionTreeClassifier",
        "from sklearn.tree import DecisionTreeClassifier",
    ),
    "decision_tree_tuned": (
        "DecisionTreeClassifier",
        "from sklearn.tree import DecisionTreeClassifier",
    ),
    "decision_tree_regressor": (
        "DecisionTreeRegressor",
        "from sklearn.tree import DecisionTreeRegressor",
    ),
    "decision_tree_regressor_tuned": (
        "DecisionTreeRegressor",
        "from sklearn.tree import DecisionTreeRegressor",
    ),
    "random_forest": (
        "RandomForestClassifier",
        "from sklearn.ensemble import RandomForestClassifier",
    ),
    "random_forest_tuned": (
        "RandomForestClassifier",
        "from sklearn.ensemble import RandomForestClassifier",
    ),
    "svm": (
        "SVC",
        "from sklearn.svm import SVC",
    ),
    "svm_tuned": (
        "SVC",
        "from sklearn.svm import SVC",
    ),
    "linear_regression": (
        "LinearRegression",
        "from sklearn.linear_model import LinearRegression",
    ),
}


def parse_preprocessing_log(log_list):
    import re

    dropped_columns = []
    imputation_rules = {}
    encoded_columns = []

    for entry in log_list:
        m = re.search(r"Dropped column '([^']+)'", entry)
        if m:
            dropped_columns.append(m.group(1))
            continue

        m = re.search(r"Dropped non-predictive column '([^']+)'", entry)
        if m:
            dropped_columns.append(m.group(1))
            continue

        m = re.search(r"Imputed '([^']+)' with median \(([^)]+)\)", entry)
        if m:
            col = m.group(1)
            val = float(m.group(2))
            imputation_rules[col] = {"method": "median", "value": val}
            continue

        m = re.search(r"Imputed '([^']+)' with mode \(([^)]+)\)", entry)
        if m:
            col = m.group(1)
            val = m.group(2)
            imputation_rules[col] = {"method": "mode", "value": f'"{val}"'}
            continue

        m = re.search(r"One-hot encoded columns: \[([^\]]*)\]", entry)
        if m:
            raw = m.group(1)
            encoded_columns = [
                c.strip().strip("'").strip('"')
                for c in raw.split(",")
                if c.strip().strip("'").strip('"')
            ]
            continue

    return dropped_columns, imputation_rules, encoded_columns


def generate_pipeline_script(export_data):
    model_name = export_data["model_name"]
    task_type = export_data.get("task_type", "classification")

    if task_type == "regression" and model_name in ("decision_tree", "decision_tree_regressor"):
        model_class, model_import = (
            "DecisionTreeRegressor",
            "from sklearn.tree import DecisionTreeRegressor",
        )
    elif task_type == "regression" and model_name in ("decision_tree_tuned", "decision_tree_regressor_tuned"):
        model_class, model_import = (
            "DecisionTreeRegressor",
            "from sklearn.tree import DecisionTreeRegressor",
        )
    else:
        model_class, model_import = MODEL_CLASS_MAP.get(
            model_name,
            ("UnknownModel", "# Could not resolve model class"),
        )

    dropped_columns, imputation_rules, encoded_columns = parse_preprocessing_log(
        export_data.get("preprocessing_log", [])
    )

    primary_metric = "accuracy" if export_data["task_type"] == "classification" else "r2"

    script_dir = os.path.join(os.path.dirname(__file__), "..", "templates")
    env = Environment(loader=FileSystemLoader(os.path.abspath(script_dir)))
    template = env.get_template("pipeline_template.py.jinja")

    print("DEBUG feature_columns:", export_data.get("feature_columns"))
    return template.render(
        model_name=model_name,
        model_class=model_class,
        model_import=model_import,
        model_params=export_data.get("model_params", {}),
        target_col=export_data["target_col"],
        task_type=export_data["task_type"],
        preprocessing_steps=export_data.get("preprocessing_log", []),
        feature_columns=list(export_data.get("feature_columns") or []),
        dropped_columns=dropped_columns,
        imputation_rules=imputation_rules,
        encoded_columns=encoded_columns,
        primary_metric=primary_metric,
        best_score=export_data.get("best_score", 0.0),
        dataset_name=export_data.get("dataset_name", "data.csv"),
        generated_at=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
    )


def generate_requirements_txt():
    return (
        "pandas>=2.0.0\n"
        "numpy>=1.24.0\n"
        "scikit-learn>=1.4.0\n"
        "joblib>=1.3.0\n"
    )


def generate_readme(model_name, task_type, best_score, dataset_name):
    return f"""# Glass Box — Exported Pipeline

## Model Info
- **Model:** {model_name}
- **Task:** {task_type}
- **Best CV Score ({('accuracy' if task_type == 'classification' else 'R2')}):** {best_score:.4f}
- **Dataset:** {dataset_name}

## Setup

```bash
pip install -r requirements.txt
```

## Run

```bash
python pipeline.py
```

## Warning

This pipeline was auto-generated by **Glass Box Auto-Tuner**.
Always validate the model on domain-specific data before using it
in production environments such as healthcare, finance, or safety-critical systems.

---
*Generated by Glass Box Auto-Tuner*
"""


def create_export_zip(export_data):
    pipeline_script = generate_pipeline_script(export_data)
    requirements = generate_requirements_txt()
    readme = generate_readme(
        export_data["model_name"],
        export_data["task_type"],
        export_data.get("best_score", 0.0),
        export_data.get("dataset_name", "data.csv"),
    )

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("pipeline.py", pipeline_script)
        zf.writestr("requirements.txt", requirements)
        zf.writestr("README.md", readme)

    return buf.getvalue()
