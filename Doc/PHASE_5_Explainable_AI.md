# PHASE 5 — Explainable AI (XAI) Integration

**Maps to proposal timeline:** October 2026 (XAI Module + System Integration)
**Goal:** Take the winning model from Phase 4 and generate SHAP and LIME explanations that a non-technical user can actually read.

---

## Step-by-step

### 5.1 SHAP — choose the right explainer per model type
Don't use a single generic explainer for everything; SHAP has model-specific explainers that are dramatically faster and more accurate:
```python
import shap

def get_shap_explainer(model, X_train, model_name):
    if model_name in ["random_forest", "decision_tree"]:
        return shap.TreeExplainer(model)
    elif model_name in ["logistic_regression", "linear_regression"]:
        return shap.LinearExplainer(model, X_train)
    else:  # SVM, KNN — no closed-form, fall back to KernelExplainer
        background = shap.sample(X_train, 50)  # small background set, KernelExplainer is slow
        return shap.KernelExplainer(model.predict, background)
```
`KernelExplainer` is the slow path — this is exactly why your risk register caps SHAP computation at 500 rows. For tree and linear models you're fast regardless; budget your testing time on the SVM/KNN case since that's where timeouts will actually happen.

### 5.2 Generate the four plot types
```python
def generate_shap_outputs(explainer, X_test_sample):
    shap_values = explainer.shap_values(X_test_sample)

    return {
        "summary": shap_values,  # beeswarm — global feature importance
        "force_single": shap_values[0],  # one prediction, detailed
        "waterfall_single": shap_values[0],  # same data, different rendering
        "feature_importance_ranked": _rank_features(shap_values, X_test_sample.columns),
    }

def _rank_features(shap_values, columns):
    import numpy as np
    mean_abs = np.abs(shap_values).mean(axis=0)
    ranked = sorted(zip(columns, mean_abs), key=lambda x: -x[1])
    return [{"feature": f, "importance": float(v)} for f, v in ranked]
```
Send raw SHAP values as JSON to the frontend and render with Chart.js/D3 rather than generating server-side Matplotlib PNGs — interactive plots (hover to see exact contribution) read as far more "intelligent system" in a demo than static images, for not much more frontend effort.

### 5.3 LIME — single-instance, human-readable
```python
from lime.lime_tabular import LimeTabularExplainer

def explain_instance(model, X_train, X_test, instance_idx, task_type, feature_names):
    explainer = LimeTabularExplainer(
        X_train.values,
        feature_names=feature_names,
        mode=task_type,
        discretize_continuous=True,
    )
    predict_fn = model.predict_proba if task_type == "classification" else model.predict
    exp = explainer.explain_instance(X_test.iloc[instance_idx].values, predict_fn, num_features=8)
    return exp.as_list()  # [(feature_description, weight), ...] — directly renderable
```
LIME's output is already close to plain English ("Fare > 31.0" contributes +0.21 to survival) — this is your best asset for the "non-technical user" persona in your target end-user list. Surface LIME first in the UI, SHAP second for users who want the rigorous global view.

### 5.4 The Explainability tab
- Global view: SHAP summary (beeswarm) + ranked feature importance bar chart.
- Local view: pick any row from the test set → show force/waterfall plot (SHAP) + plain-English LIME explanation side by side.
- Color convention: blue = pushes prediction up/positive class, red = pushes down/negative class — consistent across both SHAP and LIME so users don't have to learn two color languages.

### 5.5 Wire into the PDF report (Phase 7 will finalize the report generator, but generate the plot images here)
Export SHAP summary and one example force plot as static images (Matplotlib, server-side, just for the PDF — keep the interactive JSON path separate for the live dashboard) so the downloadable report is self-contained without needing the dashboard open.

---

## Done When

- [ ] SHAP explainer auto-selects the correct type (`TreeExplainer`/`LinearExplainer`/`KernelExplainer`) based on the winning model.
- [ ] All four SHAP plot types (summary, force, waterfall, dependence) render correctly on all 3 benchmark datasets.
- [ ] LIME explanation generates correctly for at least one classification and one regression example.
- [ ] SHAP computation stays under a reasonable time limit (test specifically with SVM on a 1000+ row dataset, your worst case).
- [ ] Explainability tab in the dashboard shows global + local views with consistent color coding.
