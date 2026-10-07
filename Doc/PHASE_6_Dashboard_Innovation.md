# PHASE 6 — Interactive Dashboard & Innovation Features

**Maps to proposal timeline:** November 2026 (Innovations Implementation)
**Goal:** Assemble every prior phase's output into one cohesive dashboard, then build the three differentiating innovations: real-time tuning sliders, the 3D loss landscape, and Eject to Production.

This is the phase your demo lives or dies on — prioritize the sliders if time runs short; they're the most visually convincing in five minutes.

---

## Step-by-step

### 6.1 Dashboard shell and navigation
Tabs: **Upload → EDA → Leaderboard → Tuning → Explainability → Export**. Keep state (dataset_id, session results) in a top-level React context so any tab can read prior results without re-fetching.

### 6.2 Real-Time Tuning Sliders (Innovation 1)
The trick is avoiding a full retrain on every slider drag. Two viable approaches, pick the simpler one:

**Approach A — debounced REST polling (recommended for FYP scope):**
```javascript
// TuningSliders.jsx
const [params, setParams] = useState({ max_depth: 10, n_estimators: 100 });
const debouncedParams = useDebounce(params, 400); // wait 400ms after last drag

useEffect(() => {
  fetch(`/api/quick-tune`, {
    method: "POST",
    body: JSON.stringify({ model_id, params: debouncedParams }),
  })
    .then(res => res.json())
    .then(data => updateMetricsAndCharts(data));
}, [debouncedParams]);
```
Backend `/quick-tune` retrains *only the selected model* (not all 5–7) on the cached preprocessed data — this is fast enough (sub-second for tree models on your benchmark dataset sizes) to feel "real time" without needing WebSockets.

**Approach B — WebSockets:** only worth the complexity if Approach A feels laggy in testing. Don't build this unless A genuinely fails your demo — it's listed as optional in your own architecture ("WebSockets/Polling").

### 6.3 3D Loss Landscape (Innovation 2)
Use the `study.trials` history saved in Phase 4:
```javascript
// LossLandscape3D.jsx using @react-three/fiber
function LossSurface({ trials }) {
  // trials: [{ params: {max_depth, n_estimators}, value: score }, ...]
  const points = trials.map(t => [t.params.max_depth, t.params.n_estimators, t.value]);
  // Build a height-mapped mesh from points (grid interpolation if trials are sparse)
  return (
    <mesh>
      <planeGeometry args={[10, 10, 32, 32]} />
      {/* displace vertices by interpolated score values */}
      <meshStandardMaterial color="steelblue" wireframe />
    </mesh>
  );
}
```
Practical tip: Optuna's TPE sampler doesn't produce a clean grid, so you'll need to interpolate (e.g., `scipy.interpolate.griddata`) the scattered trial points onto a regular surface mesh server-side before sending to Three.js — send pre-gridded data, don't try to interpolate in JavaScript.

### 6.4 Eject to Production (Innovation 3)
```python
# services/code_exporter.py
from jinja2 import Environment, FileSystemLoader

def export_pipeline(preprocessing_log, model_name, model_params, target_col):
    env = Environment(loader=FileSystemLoader("templates"))
    template = env.get_template("pipeline_template.py.jinja")
    return template.render(
        preprocessing_steps=preprocessing_log,
        model_name=model_name,
        model_params=model_params,
        target_col=target_col,
    )
```
`templates/pipeline_template.py.jinja`:
```jinja
import pandas as pd
from sklearn.{{ model_module }} import {{ model_class }}

df = pd.read_csv("your_data.csv")

# --- Preprocessing (reproduced from your session) ---
{% for step in preprocessing_steps %}
# {{ step }}
{% endfor %}

# --- Model ---
model = {{ model_class }}({{ model_params }})
X = df.drop(columns=["{{ target_col }}"])
y = df["{{ target_col }}"]
model.fit(X, y)
print("Model trained. Use model.predict(new_data) for predictions.")
```
Zip this with a `requirements.txt` listing only the libraries actually used, and a short README. This is the proposal's most genuinely novel feature versus PyCaret/H2O/TPOT/Auto-sklearn (per your own competitive analysis table) — make sure it actually produces runnable code, test it by literally running the exported script in a clean environment before your demo.

### 6.5 Disclaimer for responsible deployment
Per your own ethics section, the exported code/README must include a visible note: validate on domain-specific data before deploying in critical applications like healthcare or finance. This is a two-line addition that directly answers your "Responsible Deployment" commitment.

---

## Done When

- [ ] All 6 dashboard tabs render real data end-to-end for at least one full session (upload → export).
- [ ] Sliders update metrics and SHAP summary within ~1 second of release, without full pipeline re-run.
- [ ] 3D loss landscape renders a navigable surface (rotate/zoom) for at least the random forest tuning history.
- [ ] Eject to Production produces a `.zip` that, when extracted and run independently (`python pipeline.py`) in a clean virtual environment, reproduces a trained model without errors.
- [ ] Responsible-deployment disclaimer is present in the exported README.
