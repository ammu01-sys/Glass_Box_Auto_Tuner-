import os
import sys
import json
import time
import numpy as np
import pandas as pd
from sklearn.model_selection import cross_val_score

sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))
from app.db.init_db import init_db, SessionLocal
from app.db.models import DatasetModel
from app.services.auto_tuner import (
    evaluate_loss_landscape,
    build_model_pipeline,
    tune_model,
    _EVALUATION_CACHE
)
from app.services.preprocessing import split_data, identify_feature_types

init_db()
db = SessionLocal()

print("=" * 60)
print("3D HYPERPARAMETER LOSS LANDSCAPE INDEPENDENT VERIFICATION")
print("=" * 60)

# 1. Titanic Decision Tree
dataset_titanic = db.query(DatasetModel).filter(DatasetModel.raw_path.like('%titanic.csv')).first()
df_titanic = pd.read_csv(dataset_titanic.cleaned_path)
split_t = split_data(df_titanic, 'Survived', 'classification')
X_t, y_t = split_t['X_train'], split_t['y_train']
num_t, cat_t = identify_feature_types(X_t)

t0 = time.time()
res_dt = evaluate_loss_landscape('decision_tree', X_t, y_t, 'classification', dataset_id=dataset_titanic.id)
t_dt = time.time() - t0

print(f"\n[1] Titanic Decision Tree:")
print(f"  Total Evaluations: {res_dt['total_evaluations']} in {t_dt:.3f}s")
print(f"  Axes: X={res_dt['param_x']} {res_dt['x_values']}, Y={res_dt['param_y']} {res_dt['y_values']}")
print(f"  Min Score: {res_dt['min_score']:.6f}, Max Score: {res_dt['max_score']:.6f}")
print(f"  Best Point: {res_dt['best_point']}")

# Independent Recalculation of 4 points
sample_points = [
    (0, 0, res_dt['x_values'][0], res_dt['y_values'][0]),
    (2, 3, res_dt['x_values'][2], res_dt['y_values'][3]),
    (3, 1, res_dt['x_values'][3], res_dt['y_values'][1]),
    (5, 4, res_dt['x_values'][5], res_dt['y_values'][4]),
]

dt_comparisons = []
print("  Independent Recalculations vs API Matrix:")
for i, j, xv, yv in sample_points:
    api_score = res_dt['surface_matrix'][i][j]
    p = build_model_pipeline('decision_tree', {'max_depth': int(xv), 'min_samples_split': int(yv), 'random_state': 42}, num_t, cat_t, 'classification')
    recalc_score = round(float(np.mean(cross_val_score(p, X_t, y_t, cv=5, scoring='accuracy'))), 6)
    diff = abs(api_score - recalc_score)
    match = diff < 1e-6
    dt_comparisons.append({
        'point_index': [i, j],
        'max_depth': xv,
        'min_samples_split': yv,
        'api_score': api_score,
        'recalc_score': recalc_score,
        'difference': diff,
        'match': match
    })
    print(f"    Point ({xv}, {yv}): API={api_score:.6f} | Recalc={recalc_score:.6f} | Diff={diff:.2e} | Match={match}")

# 2. Titanic Logistic Regression
res_lr = evaluate_loss_landscape('logistic_regression', X_t, y_t, 'classification', dataset_id=dataset_titanic.id)
print(f"\n[2] Titanic Logistic Regression:")
print(f"  Total Evaluations: {res_lr['total_evaluations']}")
print(f"  Axes: X={res_lr['param_x']} {res_lr['x_values']}, Y={res_lr['param_y']} {res_lr['y_values']}")
print(f"  Min Score: {res_lr['min_score']:.6f}, Max Score: {res_lr['max_score']:.6f}")
print(f"  Best Point: {res_lr['best_point']}")

# 3. California Housing Decision Tree Regressor
dataset_ca = db.query(DatasetModel).filter(DatasetModel.raw_path.like('%california_housing.csv')).first()
df_ca = pd.read_csv(dataset_ca.cleaned_path)
split_ca = split_data(df_ca, 'MedHouseVal', 'regression')
X_ca, y_ca = split_ca['X_train'], split_ca['y_train']
num_ca, cat_ca = identify_feature_types(X_ca)

t0 = time.time()
res_ca = evaluate_loss_landscape('decision_tree_regressor', X_ca, y_ca, 'regression', dataset_id=dataset_ca.id)
t_ca = time.time() - t0

print(f"\n[3] California Housing Decision Tree Regressor:")
print(f"  Total Evaluations: {res_ca['total_evaluations']} in {t_ca:.3f}s")
print(f"  Metric: {res_ca['metric_name']}")
print(f"  Axes: X={res_ca['param_x']} {res_ca['x_values']}, Y={res_ca['param_y']} {res_ca['y_values']}")
print(f"  Min R2: {res_ca['min_score']:.6f}, Max R2: {res_ca['max_score']:.6f}")
print(f"  Best Point: {res_ca['best_point']}")

# Independent Recalculation on California Housing
sample_ca = [
    (0, 0, res_ca['x_values'][0], res_ca['y_values'][0]),
    (2, 2, res_ca['x_values'][2], res_ca['y_values'][2]),
    (4, 4, res_ca['x_values'][4], res_ca['y_values'][4]),
]
ca_comparisons = []
print("  Independent Recalculations vs API Matrix (California Housing):")
for i, j, xv, yv in sample_ca:
    api_score = res_ca['surface_matrix'][i][j]
    p = build_model_pipeline('decision_tree_regressor', {'max_depth': int(xv), 'min_samples_split': int(yv), 'random_state': 42}, num_ca, cat_ca, 'regression')
    recalc_score = round(float(np.mean(cross_val_score(p, X_ca, y_ca, cv=5, scoring='r2'))), 6)
    diff = abs(api_score - recalc_score)
    match = diff < 1e-6
    ca_comparisons.append({
        'point_index': [i, j],
        'max_depth': xv,
        'min_samples_split': yv,
        'api_score': api_score,
        'recalc_score': recalc_score,
        'difference': diff,
        'match': match
    })
    print(f"    Point ({xv}, {yv}): API={api_score:.6f} | Recalc={recalc_score:.6f} | Diff={diff:.2e} | Match={match}")

# 4. Cache Performance
t_cache = time.time()
res_cached = evaluate_loss_landscape('decision_tree', X_t, y_t, 'classification', dataset_id=dataset_titanic.id)
t_cached_ms = (time.time() - t_cache) * 1000
print(f"\n[4] Cache Performance Test:")
print(f"  Total Evaluations: {res_cached['total_evaluations']}")
print(f"  Cache Hits: {res_cached['cache_hits']}")
print(f"  Execution Time: {t_cached_ms:.2f} ms (Instant retrieval from memory cache)")

# Save verification results
results_payload = {
    'titanic_decision_tree': {
        'total_evaluations': res_dt['total_evaluations'],
        'param_x': res_dt['param_x'],
        'param_y': res_dt['param_y'],
        'x_values': res_dt['x_values'],
        'y_values': res_dt['y_values'],
        'min_score': res_dt['min_score'],
        'max_score': res_dt['max_score'],
        'best_point': res_dt['best_point'],
        'surface_matrix': res_dt['surface_matrix'],
        'independent_comparisons': dt_comparisons
    },
    'titanic_logistic_regression': {
        'total_evaluations': res_lr['total_evaluations'],
        'param_x': res_lr['param_x'],
        'param_y': res_lr['param_y'],
        'min_score': res_lr['min_score'],
        'max_score': res_lr['max_score'],
        'best_point': res_lr['best_point']
    },
    'california_housing_decision_tree': {
        'total_evaluations': res_ca['total_evaluations'],
        'param_x': res_ca['param_x'],
        'param_y': res_ca['param_y'],
        'x_values': res_ca['x_values'],
        'y_values': res_ca['y_values'],
        'min_score': res_ca['min_score'],
        'max_score': res_ca['max_score'],
        'best_point': res_ca['best_point'],
        'surface_matrix': res_ca['surface_matrix'],
        'independent_comparisons': ca_comparisons
    },
    'cache_performance': {
        'total_evaluations': res_cached['total_evaluations'],
        'cache_hits': res_cached['cache_hits'],
        'retrieval_ms': t_cached_ms
    }
}

out_path = os.path.join(os.path.dirname(__file__), 'data', 'loss_landscape_verification_results.json')
with open(out_path, 'w') as f:
    json.dump(results_payload, f, indent=2)

print(f"\n[5] Saved verification payload to: {out_path}")

