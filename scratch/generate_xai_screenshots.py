import os
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import pandas as pd
import numpy as np

os.environ.setdefault("MPLCONFIGDIR", os.path.join(os.environ.get("TEMP", "."), "mpl"))

from app.services.preprocessing import preprocess, split_data
from app.services.model_trainer import train_all_models
from app.services.xai_engine import generate_shap_explanation, generate_lime_explanation

os.makedirs("screenshots", exist_ok=True)

# Load Titanic dataset & train best model
df = pd.read_csv("backend/data/titanic.csv")
prep = preprocess(df, "Survived")
split = split_data(prep["df"], "Survived", "classification")
X_train, y_train = split["X_train"], split["y_train"]
X_test, y_test = split["X_test"], split["y_test"]

results = train_all_models(X_train, y_train, "classification")
best_res = [r for r in results if r["model_name"] == "random_forest"][0]

shap_res = generate_shap_explanation(best_res["model_object"], "random_forest", X_train, X_test, instance_idx=0)
lime_res = generate_lime_explanation(best_res["model_object"], X_train, X_test, "classification", instance_idx=0)

# 1. Figure 5.6: SHAP Global Summary Plot & Local Waterfall
fig, (ax1, ax2) = plt.subplots(1, 2, figsize=(15, 6))
fig.patch.set_facecolor('#0f172a')
for ax in (ax1, ax2):
    ax.set_facecolor('#1e293b')
    ax.tick_params(colors='#f8fafc', labelsize=10)
    for spine in ax.spines.values():
        spine.set_color('#334155')

# Global SHAP
fi = shap_res['feature_importance'][:8][::-1]
f_names = [f['feature'] for f in fi]
f_vals = [f['importance'] for f in fi]
y_pos = np.arange(len(f_names))
ax1.barh(y_pos, f_vals, color='#3b82f6', edgecolor='#60a5fa', alpha=0.9, height=0.6)
ax1.set_yticks(y_pos)
ax1.set_yticklabels(f_names, color='#f8fafc', fontweight='bold')
ax1.set_xlabel('Mean |SHAP Value| (Average Impact on Prediction Magnitude)', color='#94a3b8', fontsize=10)
ax1.set_title('Global Feature Importance (SHAP Summary)', color='#38bdf8', fontsize=13, fontweight='bold', pad=12)
ax1.grid(axis='x', linestyle='--', alpha=0.25, color='#94a3b8')

# Waterfall SHAP
wf = shap_res['waterfall'][:8][::-1]
wf_names = [f"{w['feature']} = {w['feature_value']}" for w in wf]
wf_vals = [w['shap_value'] for w in wf]
wf_colors = ['#10b981' if v > 0 else '#ef4444' for v in wf_vals]
y_pos2 = np.arange(len(wf_names))
ax2.barh(y_pos2, wf_vals, color=wf_colors, edgecolor='#ffffff', alpha=0.9, height=0.6)
ax2.set_yticks(y_pos2)
ax2.set_yticklabels(wf_names, color='#f8fafc', fontweight='bold')
ax2.axvline(0, color='#94a3b8', linestyle='--', linewidth=1)
ax2.set_xlabel('SHAP Value (+ Pushes Toward Survived=1, - Pushes Toward Died=0)', color='#94a3b8', fontsize=10)
ax2.set_title('Local Waterfall Attribution (Test Instance #0)', color='#38bdf8', fontsize=13, fontweight='bold', pad=12)
ax2.grid(axis='x', linestyle='--', alpha=0.25, color='#94a3b8')

plt.suptitle('Figure 5.6: SHAP Summary Plot and Waterfall Chart (Explainability Service FRX01, FRX02)', color='#f8fafc', fontsize=14, fontweight='bold', y=0.98)
plt.tight_layout(rect=[0, 0, 1, 0.94])
plt.savefig('screenshots/figure_5_6_shap_summary_waterfall.png', dpi=200, facecolor=fig.get_facecolor())
plt.close()

# 2. Figure 5.7: LIME Explanation
fig, ax = plt.subplots(figsize=(11, 6))
fig.patch.set_facecolor('#0f172a')
ax.set_facecolor('#1e293b')
ax.tick_params(colors='#f8fafc', labelsize=10)
for spine in ax.spines.values():
    spine.set_color('#334155')

lime_rules = lime_res['explanation'][:8][::-1]
r_names = [r['feature_rule'] for r in lime_rules]
r_weights = [r['weight'] for r in lime_rules]
r_colors = ['#10b981' if w > 0 else '#ef4444' for w in r_weights]
y_lime = np.arange(len(r_names))

ax.barh(y_lime, r_weights, color=r_colors, edgecolor='#ffffff', alpha=0.9, height=0.6)
ax.set_yticks(y_lime)
ax.set_yticklabels(r_names, color='#f8fafc', fontweight='bold')
ax.axvline(0, color='#94a3b8', linestyle='--', linewidth=1)
pred_prob = lime_res.get('prediction_probabilities', [0.2, 0.8])
pred_label = 'Survived' if pred_prob[1] >= 0.5 else 'Died'
prob_val = max(pred_prob)

ax.set_xlabel('LIME Feature Weight (+ Supports Prediction, - Opposes Prediction)', color='#94a3b8', fontsize=11)
ax.set_title(f'Test Record #0 | Outcome: {pred_label} (Confidence: {prob_val*100:.1f}%)', color='#38bdf8', fontsize=13, fontweight='bold', pad=12)
ax.grid(axis='x', linestyle='--', alpha=0.25, color='#94a3b8')

plt.suptitle('Figure 5.7: LIME Explanation for One Selected Prediction (Explainability Service FRX03)', color='#f8fafc', fontsize=14, fontweight='bold', y=0.98)
plt.tight_layout(rect=[0, 0, 1, 0.94])
plt.savefig('screenshots/figure_5_7_lime_explanation.png', dpi=200, facecolor=fig.get_facecolor())
plt.close()

print('ALL XAI FIGURES GENERATED SUCCESSFULLY.')

