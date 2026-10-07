# PHASE 3 — Automated EDA Engine

**Maps to proposal timeline:** August 2026 (EDA Module + ML Module begins)
**Goal:** Given a cleaned dataset, automatically generate statistical summaries, correlations, and distribution plots — no user configuration required.

---

## Step-by-step

### 3.1 Statistical summary service
```python
def generate_summary(df: pd.DataFrame) -> dict:
    numeric = df.select_dtypes(include=["float64", "int64"])
    categorical = df.select_dtypes(include="object")

    return {
        "shape": {"rows": len(df), "columns": len(df.columns)},
        "numeric_summary": numeric.describe().to_dict(),
        "categorical_summary": {
            col: df[col].value_counts().head(10).to_dict() for col in categorical.columns
        },
        "missing_pct": (df.isna().mean() * 100).round(2).to_dict(),
        "dtypes": df.dtypes.astype(str).to_dict(),
    }
```

### 3.2 Correlation matrix
```python
def correlation_matrix(df: pd.DataFrame) -> dict:
    numeric = df.select_dtypes(include=["float64", "int64"])
    corr = numeric.corr().round(3)
    return {"columns": list(corr.columns), "matrix": corr.values.tolist()}
```
Send this raw to the frontend and render it as a heatmap with Chart.js or D3 — don't generate a static Matplotlib PNG for this one, an interactive heatmap (hover for exact value) is a much stronger demo moment for very little extra frontend work.

### 3.3 Distribution data
For each numeric column, send histogram bin edges + counts (computed server-side with `numpy.histogram`) rather than raw values — this keeps payload size sane even on a 10,000-row dataset and matches your performance testing requirement in Section 5.2 of the proposal.

```python
def distribution_data(df: pd.DataFrame, bins: int = 20) -> dict:
    result = {}
    for col in df.select_dtypes(include=["float64", "int64"]).columns:
        counts, edges = np.histogram(df[col].dropna(), bins=bins)
        result[col] = {"counts": counts.tolist(), "bin_edges": edges.tolist()}
    return result
```

### 3.4 Target-vs-feature relationship (the most useful chart for a non-technical user)
For classification: boxplots of each numeric feature grouped by target class.
For regression: scatter plots of each numeric feature against the target.
This single view is what answers "what actually drives the outcome" before the user even gets to SHAP — it's a cheap, high-value addition that makes the EDA tab feel intelligent rather than just descriptive.

### 3.5 Frontend EDA dashboard
- Use `react-chartjs-2` for histograms and bar charts.
- A simple HTML table (sortable) for the numeric/categorical summary — don't over-engineer this with a charting library, a table is the right tool.
- The correlation heatmap can be a custom SVG grid or a lightweight library like `react-heatmap-grid`.

---

## Done When

- [ ] `/eda/{dataset_id}` returns summary stats, correlation matrix, and distribution data for all 3 benchmark datasets in under 2 seconds.
- [ ] Frontend renders at least: summary table, correlation heatmap, histogram per numeric column, target-vs-feature view.
- [ ] Dataset quality score (from Phase 2) is surfaced visually on this same screen, before the user proceeds to training.
- [ ] Performance-tested with a synthetic 10,000-row dataset to confirm response time stays reasonable (this is your Section 5.2 performance test, done early).
