import shap
import numpy as np
import pandas as pd
import joblib
import os
from lime.lime_tabular import LimeTabularExplainer
from sklearn.pipeline import Pipeline

def extract_pipeline_parts(model):
    """
    Extract the preprocessor and estimator from a Pipeline, or return model as-is.
    """
    if isinstance(model, Pipeline):
        preprocessor = model.named_steps.get("preprocessor")
        estimator = model.named_steps.get("model")
        return preprocessor, estimator
    return None, model


def transform_data(preprocessor, X_train, X_test):
    """
    Transform raw X_train and X_test using the fitted preprocessor,
    and extract clean transformed feature names.
    """
    if preprocessor is None:
        return X_train, X_test, X_train.columns.tolist()

    X_train_trans = preprocessor.transform(X_train)
    X_test_trans = preprocessor.transform(X_test)

    if hasattr(preprocessor, "get_feature_names_out"):
        raw_names = list(preprocessor.get_feature_names_out())
        feature_names = [f.split("__")[-1] for f in raw_names]
    else:
        feature_names = [f"feature_{i}" for i in range(X_train_trans.shape[1])]

    # Convert sparse matrices to dense arrays if needed
    if hasattr(X_train_trans, "toarray"):
        X_train_trans = X_train_trans.toarray()
    if hasattr(X_test_trans, "toarray"):
        X_test_trans = X_test_trans.toarray()

    df_train_trans = pd.DataFrame(X_train_trans, columns=feature_names)
    df_test_trans = pd.DataFrame(X_test_trans, columns=feature_names)

    return df_train_trans, df_test_trans, feature_names


def get_shap_explainer(estimator, model_name, X_train_trans):
    """
    Return appropriate SHAP explainer based on model architecture with fallback.
    - TreeExplainer for decision_tree (classification and regression) and random_forest.
    - LinearExplainer for linear_regression and logistic_regression.
    - KernelExplainer for SVM (knn removed).
    """
    name = str(model_name).lower()
    
    # 1. Tree-based explainer (decision_tree for classification & regression, random_forest)
    if any(t in name for t in ["tree", "forest", "gbm", "xgb"]):
        try:
            return shap.TreeExplainer(estimator)
        except Exception:
            pass

    # 2. Linear explainer (linear_regression, logistic_regression)
    if any(l in name for l in ["logistic", "linear", "ridge", "lasso"]):
        try:
            masker = shap.maskers.Independent(X_train_trans)
            return shap.LinearExplainer(estimator, masker=masker)
        except Exception:
            pass

    # 3. Kernel explainer fallback (kept for SVM; knn removed)
    background = shap.sample(X_train_trans, min(50, len(X_train_trans)))
    predict_fn = estimator.predict_proba if hasattr(estimator, "predict_proba") else estimator.predict
    return shap.KernelExplainer(predict_fn, background)


def generate_shap_explanation(model, model_name, X_train, X_test, instance_idx=0):
    """
    Generate global feature importance, summary matrix, and local waterfall SHAP explanations.
    """
    preprocessor, estimator = extract_pipeline_parts(model)
    df_train_trans, df_test_trans, feature_names = transform_data(preprocessor, X_train, X_test)

    sample_limit = min(300, len(df_test_trans))
    X_sample = df_test_trans.iloc[:sample_limit]

    explainer = get_shap_explainer(estimator, model_name, df_train_trans)
    shap_vals = explainer.shap_values(X_sample)

    # Handle multi-output or binary classification SHAP outputs
    if isinstance(shap_vals, list) and len(shap_vals) >= 2:
        shap_matrix = np.array(shap_vals[1])
    elif isinstance(shap_vals, np.ndarray) and len(shap_vals.shape) == 3:
        shap_matrix = shap_vals[:, :, 1]
    else:
        shap_matrix = np.array(shap_vals)

    # Global Feature Importance: mean absolute SHAP values across sample
    mean_abs = np.abs(shap_matrix).mean(axis=0)
    feature_importance = [
        {"feature": feature_names[i], "importance": round(float(mean_abs[i]), 6)}
        for i in range(len(feature_names))
    ]
    feature_importance.sort(key=lambda x: -x["importance"])

    # Local Instance Explanation for requested instance_idx
    safe_idx = min(instance_idx, len(df_test_trans) - 1)
    instance_shap_values = shap_matrix[safe_idx].tolist() if len(shap_matrix) > safe_idx else shap_matrix[0].tolist()
    instance_raw_features = X_test.iloc[safe_idx].to_dict()
    instance_trans_features = df_test_trans.iloc[safe_idx].to_dict()

    waterfall = [
        {
            "feature": feature_names[i],
            "shap_value": round(float(instance_shap_values[i]), 6),
            "feature_value": round(float(X_sample.iloc[0, i] if safe_idx == 0 and len(X_sample) > 0 else df_test_trans.iloc[safe_idx, i]), 4)
        }
        for i in range(len(feature_names))
    ]
    waterfall.sort(key=lambda x: -abs(x["shap_value"]))

    return {
        "feature_importance": feature_importance,
        "instance_explanation": {
            "instance_idx": safe_idx,
            "shap_values": instance_shap_values,
            "feature_names": feature_names,
            "raw_features": instance_raw_features,
            "trans_features": instance_trans_features
        },
        "waterfall": waterfall,
        "summary_data": {
            "shap_matrix": shap_matrix[:20].tolist(),
            "feature_names": feature_names,
            "sample_size": len(X_sample)
        }
    }


def generate_lime_explanation(model, X_train, X_test, task_type, instance_idx=0):
    """
    Generate local LIME explanation on the requested instance index.
    """
    preprocessor, estimator = extract_pipeline_parts(model)
    df_train_trans, df_test_trans, feature_names = transform_data(preprocessor, X_train, X_test)

    mode = "classification" if task_type == "classification" else "regression"
    safe_idx = min(instance_idx, len(df_test_trans) - 1)

    explainer = LimeTabularExplainer(
        df_train_trans.values,
        feature_names=feature_names,
        mode=mode,
        discretize_continuous=True,
        random_state=42
    )

    if task_type == "classification" and hasattr(estimator, "predict_proba"):
        predict_fn = estimator.predict_proba
        probabilities = estimator.predict_proba([df_test_trans.iloc[safe_idx].values])[0].tolist()
        pred_class = int(np.argmax(probabilities))
    else:
        predict_fn = estimator.predict
        raw_pred = float(estimator.predict([df_test_trans.iloc[safe_idx].values])[0])
        probabilities = [1.0 - raw_pred, raw_pred] if task_type == "classification" else [raw_pred]
        pred_class = int(round(raw_pred)) if task_type == "classification" else raw_pred

    exp = explainer.explain_instance(
        df_test_trans.iloc[safe_idx].values,
        predict_fn,
        num_features=min(8, len(feature_names))
    )

    # Robust intercept parsing
    if isinstance(exp.intercept, dict):
        if 1 in exp.intercept:
            intercept_val = exp.intercept[1]
        elif pred_class in exp.intercept:
            intercept_val = exp.intercept[pred_class]
        elif len(exp.intercept) > 0:
            intercept_val = list(exp.intercept.values())[0]
        else:
            intercept_val = 0.0
    elif isinstance(exp.intercept, (list, np.ndarray)):
        intercept_val = exp.intercept[1] if (len(exp.intercept) > 1 and task_type == "classification") else exp.intercept[0]
    else:
        intercept_val = float(exp.intercept) if exp.intercept is not None else 0.0

    return {
        "instance_index": safe_idx,
        "explanation": [
            {
                "feature_rule": feat,
                "weight": round(float(weight), 6),
                "is_positive": bool(weight > 0)
            }
            for feat, weight in exp.as_list()
        ],
        "prediction": pred_class,
        "probabilities": [round(float(p), 4) for p in probabilities],
        "intercept": round(float(intercept_val), 6)
    }


def load_model(dataset_id, model_name):
    paths_to_try = [
        os.path.join("data", "models", f"{dataset_id}_{model_name}.pkl"),
        os.path.join("backend", "data", "models", f"{dataset_id}_{model_name}.pkl"),
    ]

    for path in paths_to_try:
        if os.path.exists(path):
            return joblib.load(path)

    raise FileNotFoundError(
        f"Model file not found for dataset_id='{dataset_id}', model_name='{model_name}'. "
        f"Tried: {', '.join(paths_to_try)}"
    )
