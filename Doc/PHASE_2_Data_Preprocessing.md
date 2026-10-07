# PHASE 2 — Data Input & Preprocessing Module

**Maps to proposal timeline:** June–July 2026 (Backend Development)
**Goal:** A user can upload a CSV/Excel file and get back a cleaned, analysis-ready dataset, with every transformation logged so it can later be replayed in the "Eject to Production" export.

---

## Step-by-step

### 2.1 Upload endpoint
```python
# routers/upload.py
from fastapi import APIRouter, UploadFile, File
import pandas as pd, uuid, os

router = APIRouter()
MAX_SIZE_MB = 50

@router.post("/upload")
async def upload_dataset(file: UploadFile = File(...)):
    contents = await file.read()
    if len(contents) > MAX_SIZE_MB * 1024 * 1024:
        return {"status": "error", "message": "File exceeds 50MB limit"}

    dataset_id = str(uuid.uuid4())
    raw_path = f"data/raw/{dataset_id}_{file.filename}"
    os.makedirs("data/raw", exist_ok=True)
    with open(raw_path, "wb") as f:
        f.write(contents)

    df = pd.read_csv(raw_path) if file.filename.endswith(".csv") else pd.read_excel(raw_path)
    return {
        "status": "ok",
        "data": {
            "dataset_id": dataset_id,
            "rows": len(df),
            "columns": list(df.columns),
            "preview": df.head(5).to_dict(orient="records"),
        },
    }
```
Validate format and size *before* reading into pandas — a malformed 50MB file shouldn't crash the EDA step downstream.

### 2.2 Preprocessing service
Build this as a pure-function service (`services/preprocessing.py`) — no FastAPI imports — so it's directly reusable by the "Eject to Production" code generator in Phase 6.

```python
def preprocess(df: pd.DataFrame, target_col: str) -> dict:
    log = []  # every transformation gets logged, this becomes the exported script

    # 1. Missing values
    for col in df.columns:
        if df[col].isna().sum() > 0:
            if df[col].dtype in ["float64", "int64"]:
                df[col] = df[col].fillna(df[col].median())
                log.append(f"Filled missing in '{col}' with median")
            else:
                df[col] = df[col].fillna(df[col].mode()[0])
                log.append(f"Filled missing in '{col}' with mode")

    # 2. Duplicates
    before = len(df)
    df = df.drop_duplicates()
    log.append(f"Dropped {before - len(df)} duplicate rows")

    # 3. Encoding
    cat_cols = df.select_dtypes(include="object").columns.drop(target_col, errors="ignore")
    df = pd.get_dummies(df, columns=cat_cols)
    log.append(f"One-hot encoded: {list(cat_cols)}")

    # 4. Outliers (IQR, flagged not auto-removed — user decides)
    outlier_flags = {}
    for col in df.select_dtypes(include=["float64", "int64"]).columns:
        q1, q3 = df[col].quantile(0.25), df[col].quantile(0.75)
        iqr = q3 - q1
        outlier_flags[col] = int(((df[col] < q1 - 1.5*iqr) | (df[col] > q3 + 1.5*iqr)).sum())

    return {"df": df, "log": log, "outlier_flags": outlier_flags}
```

### 2.3 Task-type auto-detection
This is what later decides "5 models" vs "2–3 models":
```python
def detect_task_type(df: pd.DataFrame, target_col: str) -> str:
    if df[target_col].dtype == "object" or df[target_col].nunique() <= 20:
        return "classification"
    return "regression"
```
Heuristic threshold (`nunique() <= 20`) is a judgment call — document it in your report so it doesn't look arbitrary in the viva. A numeric target with only 3 unique values (e.g., a 1–5 rating) should be treated as classification, not regression.

### 2.4 Train/test split
```python
from sklearn.model_selection import train_test_split

def split(df, target_col, task_type):
    X, y = df.drop(columns=[target_col]), df[target_col]
    stratify = y if task_type == "classification" else None
    return train_test_split(X, y, test_size=0.2, stratify=stratify, random_state=42)
```
Fix `random_state=42` everywhere — reproducibility matters for your evaluation section and for your supervisor re-running your results.

### 2.5 Dataset quality score (optional module, but cheap to add now)
Combine missing %, duplicate %, and outlier % into a single 0–100 score shown before training starts. This single number is what your risk register calls "data quality score displayed to user" — it directly mitigates your top-listed risk.

---

## Test it against your 3 benchmark datasets

- Titanic: confirm `Age` gets median-imputed, `Embarked` mode-imputed, `Sex`/`Embarked` one-hot encoded.
- Iris: confirm zero missing values, task type detected as classification (3 classes).
- California Housing: confirm task type detected as regression (continuous `MedHouseVal` target).

## Done When

- [ ] `/upload` accepts CSV and Excel, rejects >50MB and malformed files with a clear error.
- [ ] Preprocessing handles missing values, duplicates, encoding, and flags outliers without crashing on any of the 3 benchmark datasets.
- [ ] Task-type detection is correct on all 3 benchmark datasets.
- [ ] Every transformation is captured in a `log` list (this is what Phase 6's code exporter will consume).
- [ ] Unit tests written for `preprocess()` and `detect_task_type()` (pytest) — start your test suite now, not in Phase 7.
